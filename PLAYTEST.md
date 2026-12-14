# 两部 iPhone 试玩 · 无需网页版编辑器

## 先停用曾经泄露口令的旧入口

用旧账号在 Safari 打开 [GitHub Codespaces](https://github.com/codespaces)，找到 our-little-island，点旁边的 **… → Stop codespace**。不要删除，原 SQLite 存档仍在该空间。GitHub 对停止的空间有保留期限，注意删除提醒。分支更新不会改写正在运行的旧服务。更新后的启动脚本会在首次启动时轮换旧格式的口令文件，不动数据库。尚未取得现有空间的管理权限，无法远程确认轮换。

## 新的临时试玩入口

需要一人登录 Render。另一人只需要最终游戏网址、自己的新口令和游戏房间码。不要复用旧口令，不要将新口令发到聊天或 GitHub。

1. 用 Safari 打开 [Render 控制台](https://dashboard.render.com/)，选 **GitHub** 登录。需要授权时只选 csjgl1/our-little-island。若要求付费、升级或绑定银行卡，先停止。
2. 点 **New + → Blueprint**，选择 **our-little-island → Connect**。分支 **Branch** 必须选 **feature/island-coop**。Blueprint Path 使用 **render.yaml**，名称可填 island-trial。若默认 main 找不到配置，切换分支。若看不到分支选择，用下方备用方法。
3. 在 ISLAND_KEY_A 和 ISLAND_KEY_B 两栏各填一串新的不同随机口令，建议用密码管理器生成至少 24 位英文字母和数字。保存好两串口令，另一半只需要 B。
4. 核对只有一个 **Free** Web Service、无付费磁盘、预计费用为 **$0**，再点 **Deploy Blueprint** 或 **Apply**。点开新服务等待 **Live**。若出现费用请停止。
5. 点服务名称下的 **https://…onrender.com**，这是两人共用的游戏网址。休眠后首次打开可能需要等待。用 Safari 直接打开网址，避免在其他应用内嵌窗口打开。网址末尾加 /health 应看到 {"ok":true}。
6. 两人分别输入 A、B 口令。第一人「创建小岛 → 出发上岛」，发送左上角的六位房间码。第二人「加入小岛」，填房间码，「出发上岛」。两端应显示 2/2。横屏走动、仓库存取并核对同步。若服务是 Live 但仍白屏，只分享不带口令和参数的服务域名。

### 看不到 Blueprint 分支时

选 **New + → Web Service → Public Git Repository**，输入 https://github.com/csjgl1/our-little-island ，选择 **feature/island-coop** 分支、**Docker**、**Free**。Environment Variables 添加上面两把口令和 ISLAND_EPHEMERAL（值为 1），Health Check Path 填 /health。确认费用为零再点 **Deploy Web Service**。只部署一次。

## 存档边界

- Render 免费实例的本地磁盘会重置。试玩仍用 SQLite，另把加密恢复副本存入两人的浏览器。仅在服务端完全空库时，点「继续回岛」可以从本机副本恢复。由最后游玩者先回岛。另一台设备可能有更旧的副本，先恢复的版本生效。已有数据库不会被浏览器覆盖。
- 保持相同的域名、浏览器、口令及 A/B 顺序。不要用无痕模式或清除网站数据。换口令、浏览器清理或两机丢失会导致副本不可用。每次结束前点房间码 → 下载全岛备份 → 下载，保存到「文件」App。此文件是离线 SQLite 备份，恢复需管理员操作。
- 新服务无法自动取得旧 Codespace 的数据库。如果必须接续旧岛，请保留原空间和备份，先不要在新服务建岛。未完成跨主机迁移。
- 长期运行请使用有持久存储的单实例。仓库另附 Docker Compose 配置。临时免费服务没有持久磁盘或始终在线承诺。
