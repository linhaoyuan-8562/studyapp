# 学习

为高中数学复习设计的离线应用。覆盖第 0 至 15 课，内置 48 个知识点、51 个拓展专题、195 道数字作答题和 16 个参数实验。阅读和普通练习不需要账号或网络。参见 [实际验收记录](STATUS.md)。

## 下载与安装

| 设备 | 安装文件 | 环境 |
|---|---|---|
| Android 手机、平板 | [Study-1.0.apk](https://github.com/linhaoyuan-8562/studyapp/raw/refs/heads/main/releases/Study-1.0.apk) | Android 8.0 起，需要较新的 Android System WebView，建议 Chromium 111 以上 |
| Windows x64 | [Study-Setup-x64.exe](https://github.com/linhaoyuan-8562/studyapp/raw/refs/heads/main/releases/Study-Setup-x64.exe) | 建议 Windows 10/11、.NET Framework 4.8 和 Microsoft Edge WebView2 Runtime |

先核对 [SHA-256](releases/SHA256SUMS)。APK 使用项目独立签名，包名为 `cn.study.local`。Windows 安装器按当前用户安装，没有 Authenticode 签名，系统可能显示未知发布者。安装目录为本地应用数据目录下的 Programs/StudyApp。卸载程序保留 StudyLocal 中的用户数据。

## 使用

1. 首页直接开始，或在「学习」按教材、考点和前置知识选择。阅读页展开例题步骤，可收藏、记笔记或添加日期计划。
2. 实验支持引导示例、重置和参数对照。坐标图可以拖动和缩放。不同知识点可共用同课实验。
3. 在「训练」选择难度，或进入拓展题。输入数字、小数或整数分母的分数，负数使用减号。误差小于 0.0000001 判为正确。代数推导放在步骤栏，普通判题只比较最终数值。
4. 「我的」可重做错题、编辑错因、标记复习、查看笔记和调整 AI 建议等级。建议需本人确认。未配置服务时，作答保留为待评估。
5. 「设置」可切换三种配色、四种主题、两档玻璃和字号。导出的 JSON **含笔记和作答明文**，请私下保管。恢复将覆盖记录和内容包。卸载或换设备前请手动备份。

### 可选 AI

填写兼容 OpenAI Chat Completions 的 HTTPS 基础地址（通常以 `/v1` 结尾）、模型名和自己的 API 密钥。保存后可测试。每次请求前检查面板展示的上下文，内容将直接发送给所填服务商，可能计费。Plus 订阅不含应用内 API 费用。密钥不写入课程、普通备份或仓库。采用 Android Keystore 保护的 AES-GCM 或 Windows 当前用户 DPAPI。使用 AI 时需遵守提供商条款。

## 项目结构

- [需求](docs/PRD.md)、[工程基线](docs/ENGINEERING.md)、[实现决策](docs/implementation.md)、[第三方声明](docs/THIRD_PARTY.md)
- [课程源](content/math/)、[逐页主题映射](content/validation/原页.csv)、[知识点索引](content/validation/知识点.csv)
- `shared/` 包含界面、模型、离线公式资源和实验。两端只打包此目录中的教学资产。
- `android/` 包含 Kotlin 宿主、原生玻璃标题栏和 Android 服务。 `windows/` 包含 C# 宿主和 NSIS 安装定义。
- `tests/` 和 `tools/` 包含回归测试、课程编译、构建和签名脚本。安装包放在 `releases/`。

## 从源码构建

在 Linux x86-64 上，先准备 Python 3.12、Node 24、JDK 21、Android SDK Platform 36 和 Build Tools 35.0.0。设置 JAVA_HOME 和 ANDROID_HOME。首次 Gradle 构建需联网。仓库带有 Gradle 8.11.1 Wrapper。

```bash
python tools/pack.py
node tests/math.js
./gradlew :android:assembleRelease :android:lintRelease
SIGNING_DIR=/private/path bash tools/sign.sh
```

最后一步需要自己准备仓库外的 PKCS12 文件 study.p12（一个私钥条目）和包含其密码的 pass 文件，权限仅限所有者。若更换证书无法原地覆盖安装，请保留原签名材料。未签名产物位于 android/build/outputs/apk/release。

Windows 交叉构建使用 .NET SDK 8.0.408 中的 Roslyn 和 NSIS 3.11。工具下载到仓库外，安装器不包含开发环境。

```bash
export SDK_ROOT="$HOME/study-windows-tools"
bash tools/windows-deps.sh
bash tools/windows.sh
python tests/release.py
python tests/ui.py
(cd releases && sha256sum -c SHA256SUMS)
```

界面测试依赖 Python Playwright、系统 Chromium（/usr/bin/chromium）、中文字体和本机回环端口。修改任一共享文件后需重建两端，再更新校验值。
