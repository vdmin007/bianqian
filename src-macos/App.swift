import Cocoa
import WebKit
import Foundation

// 轻量级本地 HTTP 服务器
class LocalServer {
    let distPath: String
    var port: Int = 0
    var serverSocket: Int32 = -1

    init(distPath: String) {
        self.distPath = distPath
    }

    func start() -> Int {
        for p in 18880..<18900 {
            let sock = socket(AF_INET, SOCK_STREAM, 0)
            if sock < 0 { continue }

            var addr = sockaddr_in()
            addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
            addr.sin_family = sa_family_t(AF_INET)
            addr.sin_port = UInt16(p).bigEndian
            addr.sin_addr.s_addr = INADDR_ANY

            var value: Int32 = 1
            setsockopt(sock, SOL_SOCKET, SO_REUSEADDR, &value, socklen_t(MemoryLayout<Int32>.size))

            let bindResult = withUnsafePointer(to: &addr) { ptr in
                ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sockPtr in
                    Darwin.bind(sock, sockPtr, socklen_t(MemoryLayout<sockaddr_in>.size))
                }
            }

            if bindResult < 0 {
                close(sock)
                continue
            }
            if listen(sock, 5) < 0 {
                close(sock)
                continue
            }

            serverSocket = sock
            port = p

            DispatchQueue.global(qos: .userInteractive).async { [self] in
                while true {
                    let client = accept(serverSocket, nil, nil)
                    if client >= 0 {
                        handleConnection(client)
                    }
                }
            }
            return p
        }
        return 0
    }

    private func handleConnection(_ client: Int32) {
        defer { close(client) }

        let buf = UnsafeMutablePointer<UInt8>.allocate(capacity: 8192)
        defer { buf.deallocate() }
        let n = recv(client, buf, 8192, 0)
        guard n > 0 else { return }

        guard let request = String(bytes: UnsafeRawBufferPointer(start: buf, count: n), encoding: .ascii),
              let firstLine = request.components(separatedBy: "\r\n").first else { return }
        let parts = firstLine.components(separatedBy: " ")
        guard parts.count >= 2 else { return }

        var path = parts[1]
        if path == "/" { path = "/index.html" }
        if path.hasPrefix("/") { path = String(path.dropFirst()) }

        // 安全检查：防止路径遍历
        guard !path.contains("..") else {
            send404(client)
            return
        }

        let filePath = (distPath as NSString).appendingPathComponent(path)

        let ext = (path as NSString).pathExtension.lowercased()
        let contentType: String

        // API 端点：执行 AppleScript
        if path == "api/notes" {
            handleNotesAPI(client: client)
            return
        }

        switch ext {
        case "html": contentType = "text/html; charset=utf-8"
        case "js":   contentType = "application/javascript; charset=utf-8"
        case "css":  contentType = "text/css; charset=utf-8"
        case "json": contentType = "application/json"
        case "png":  contentType = "image/png"
        case "jpg", "jpeg": contentType = "image/jpeg"
        case "svg":  contentType = "image/svg+xml"
        case "ico":  contentType = "image/x-icon"
        default:     contentType = "application/octet-stream"
        }

        if let data = FileManager.default.contents(atPath: filePath) {
            var header = "HTTP/1.1 200 OK\r\n"
            header += "Content-Type: \(contentType)\r\n"
            header += "Content-Length: \(data.count)\r\n"
            header += "Connection: close\r\n"
            header += "Cache-Control: no-cache\r\n"
            header += "\r\n"

            var headerData = header.data(using: .ascii)!
            headerData.append(data)
            headerData.withUnsafeBytes { ptr in
                guard let base = ptr.baseAddress else { return }
                _ = send(client, base.assumingMemoryBound(to: UInt8.self), headerData.count, 0)
            }
        } else {
            send404(client)
        }
    }

    private func send404(_ client: Int32) {
        let body = "404 Not Found"
        var header = "HTTP/1.1 404 Not Found\r\n"
        header += "Content-Type: text/plain\r\n"
        header += "Content-Length: \(body.utf8.count)\r\n"
        header += "Connection: close\r\n"
        header += "\r\n"
        header += body
        if let d = header.data(using: .ascii), let base = d.withUnsafeBytes({ $0.baseAddress }) {
            _ = send(client, base.assumingMemoryBound(to: UInt8.self), d.count, 0)
        }
    }

    private func handleNotesAPI(client: Int32) {
        let script = """
        tell application "Notes"
            set noteList to {}
            repeat with theNote in notes
                set noteName to name of theNote
                set noteBody to body of theNote
                if noteBody is not "" then
                    set end of noteList to noteName & "|||" & noteBody
                end if
            end repeat
            return noteList
        end tell
        """
        var output = ""
        let task = Process()
        task.launchPath = "/usr/bin/osascript"
        task.arguments = ["-e", script]
        let pipe = Pipe()
        task.standardOutput = pipe
        task.standardError = pipe
        do {
            try task.run()
            task.waitUntilExit()
            let data = pipe.fileHandleForReading.readDataToEndOfFile()
            output = String(data: data, encoding: .utf8) ?? ""
        } catch {
            output = "ERROR: \(error.localizedDescription)"
        }

        var header = "HTTP/1.1 200 OK\r\n"
        header += "Content-Type: application/json; charset=utf-8\r\n"
        header += "Access-Control-Allow-Origin: *\r\n"
        header += "Connection: close\r\n"
        header += "\r\n"

        // 返回 JSON 数组
        let lines = output.trimmingCharacters(in: .whitespacesAndNewlines)
            .components(separatedBy: "\n")
            .filter { !$0.trimmingCharacters(in: .whitespaces).isEmpty }
            .map { $0.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"") }
            .map { "\"\($0)\"" }
            .joined(separator: ",")
        let json = "[\(lines)]"

        var respData = header.data(using: .ascii)!
        respData.append(json.data(using: .utf8)!)
        if let base = respData.withUnsafeBytes({ $0.baseAddress }) {
            _ = send(client, base.assumingMemoryBound(to: UInt8.self), respData.count, 0)
        }
    }
}

// App 主体
class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    var window: NSWindow!
    var webView: WKWebView!
    var statusItem: NSStatusItem!

    func log(_ msg: String) {
        let logPath = "/tmp/dailyclean_debug.log"
        let ts = DateFormatter()
        ts.dateFormat = "HH:mm:ss.SSS"
        let line = "[\(ts.string(from: Date()))] \(msg)\n"
        if let fh = try? FileHandle(forWritingTo: URL(fileURLWithPath: logPath)) {
            fh.seekToEndOfFile()
            fh.write(line.data(using: .utf8)!)
            fh.closeFile()
        } else {
            try? line.write(toFile: logPath, atomically: false, encoding: .utf8)
        }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        log("appDidFinishLaunching")
        setupTray()
        setupMenu()
        NSApp.setActivationPolicy(.accessory)
        startServerAndWindow()
    }

    func startServerAndWindow() {
        let execPath = CommandLine.arguments[0]
        let execURL = URL(fileURLWithPath: execPath).standardized
        let bundleURL = execURL
            .deletingLastPathComponent()
            .deletingLastPathComponent()
            .deletingLastPathComponent()

        let distPath = bundleURL.appendingPathComponent("Contents/Resources/dist").path
        log("distPath: \(distPath)")
        log("dist exists: \(FileManager.default.fileExists(atPath: distPath))")

        // 启动本地 HTTP 服务器
        let server = LocalServer(distPath: distPath)
        let port = server.start()
        log("HTTP server started on port \(port)")

        guard port > 0 else {
            log("FATAL: Could not start HTTP server!")
            return
        }

        // 创建 WebView
        let config = WKWebViewConfiguration()
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.autoresizingMask = [.width, .height]

        let url = URL(string: "http://localhost:\(port)/index.html")!
        let request = URLRequest(url: url)
        log("Loading: \(url.absoluteString)")
        webView.load(request)

        // 窗口
        window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1100, height: 750),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        window.title = "便签"
        window.center()
        window.setFrameAutosaveName("DailyCleanMainWindow")
        window.contentView = webView
        window.minSize = NSSize(width: 800, height: 600)
        window.backgroundColor = NSColor.white
        window.isOpaque = true
        window.delegate = self
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        log("window shown")
    }

    func setupTray() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem.button?.title = "🍃"
        statusItem.button?.toolTip = "便签"

        let menu = NSMenu()
        menu.addItem(withTitle: "📋 打开便签", action: #selector(showWindow), keyEquivalent: "")
        menu.addItem(NSMenuItem.separator())
        menu.addItem(withTitle: "❌ 退出", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        statusItem.menu = menu
    }

    @objc func showWindow() {
        if window == nil {
            // 窗口被释放了，重新创建
            window = NSWindow(
                contentRect: NSRect(x: 0, y: 0, width: 1100, height: 750),
                styleMask: [.titled, .closable, .miniaturizable, .resizable],
                backing: .buffered,
                defer: false
            )
            window.title = "便签"
            window.center()
            window.setFrameAutosaveName("DailyCleanMainWindow")
            window.contentView = webView
            window.minSize = NSSize(width: 800, height: 600)
            window.backgroundColor = NSColor.white
            window.isOpaque = true
            window.delegate = self
        }
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    func setupMenu() {
        let mainMenu = NSMenu()
        let appMenu = NSMenu()
        let appItem = NSMenuItem(); appItem.submenu = appMenu
        appMenu.addItem(withTitle: "关于便签", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(NSMenuItem.separator())
        appMenu.addItem(withTitle: "退出便签", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        mainMenu.addItem(appItem)
        NSApp.mainMenu = mainMenu
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        log("didFinish: \(webView.url?.absoluteString ?? "nil")")
        DispatchQueue.main.asyncAfter(deadline: .now() + 3.0) { [self] in
            webView.evaluateJavaScript("document.body.innerText.substring(0, 300)") { result, error in
                self.log("Page text: \(result ?? "nil")")
            }
            webView.evaluateJavaScript("document.querySelectorAll('*').length") { result, _ in
                self.log("DOM elements: \(result ?? "nil")")
            }
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        log("didFail: \(error.localizedDescription)")
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        log("didFailProvisional: \(error.localizedDescription)")
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { return false }
}

extension AppDelegate: NSWindowDelegate {
    func windowShouldClose(_ sender: NSWindow) -> Bool {
        // 关闭窗口时隐藏而非退出
        sender.orderOut(nil)
        return false
    }

    func windowWillClose(_ notification: Notification) {
        // 保留 window 引用，不设 nil
    }
}

let delegate = AppDelegate()
NSApplication.shared.delegate = delegate
_ = NSApplicationMain(CommandLine.argc, CommandLine.unsafeArgv)
