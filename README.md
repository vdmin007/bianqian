# 便签 📝

一款简洁的 macOS 任务管理应用，采用 Swift + Vue 3 开发。

## 功能

- ✅ **今日待办** - 快速添加和管理今日任务
- 🎯 **四象限** - 按重要紧急程度分类管理
- 📝 **任务列表** - 全部任务查看和分类管理
- 🍅 **番茄钟** - 专注计时器
- 📅 **日历** - 任务日历视图
- 🌙 **暗色主题** - 支持跟随系统切换
- 📥 **备忘录导入** - 从 Apple 备忘录导入任务

## 技术栈

- **前端**: Vue 3 + Pinia + Vue Router
- **原生壳**: Swift + WKWebView
- **构建**: Vite

## 开发

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 编译 Swift 壳
swiftc -o release/DailyClean.app/Contents/MacOS/DailyClean \
  -framework Cocoa -framework WebKit \
  src-macos/App.swift
```

## 许可证

MIT
