# 两部 iPhone 试玩 v0.1

只需一人登录 GitHub。另一人用 Safari 打开游戏网址。首次设置建议横屏，先关闭控制中心的竖排方向锁定。在 Safari 地址栏点页面菜单，选择「请求桌面网站」，不要在微信内置浏览器里操作。

## 第一次启动

1. 用 Safari 登录 GitHub，先在 [账单及用量](https://github.com/settings/billing) 查看个人账户 Codespaces 剩余额度。只在有包含额度、且确认不会产生额外收费时继续。不要添加付款方式或开启超额付费。
2. 打开 [本分支的 Codespaces 创建页](https://github.com/codespaces/new?repo=csjgl1%2Four-little-island&ref=feature%2Fisland-coop)。若未自动选好，在 Repository 选 csjgl1/our-little-island，Branch 选 feature/island-coop，机器选 2-core。也可从 [分支](https://github.com/csjgl1/our-little-island/tree/feature/island-coop) 点绿色 Code → Codespaces → Create codespace on feature/island-coop。创建一次即可。
3. 点 **Create codespace**，等编辑器完成安装。点左侧两个重叠文件的图标 **Explorer**，展开 **data**。看到 **试玩网址.txt** 表示服务器已通过健康检查。如果还没看到，点文件栏上方的刷新图标。启动出错可查看 data/服务日志.txt。
4. 打开 **两人登录.txt**。你复制第一行等号后面的口令 A，老婆使用第二行等号后面的口令 B。不要把整个文件、截图、GitHub 密码或编辑器地址分享出去。
5. 在编辑器左上角菜单选 **View → Terminal**，在底部选 **Ports（端口）**。若没看到，点面板的「…」或选 **View → Command Palette** 搜索 **Ports: Focus on Ports View**。长按 **3000** 那一行，选 **Port Visibility → Public**，确认只开放 3000。若触屏长按无法打开菜单，可连接鼠标右键操作。若账号策略禁止 Public，该方式无法给另一位玩家开放，请勿移除应用登录保护。
6. **Public 使登录页可从互联网访问。游戏、存档和联机仍需个人口令。** 打开 data/试玩网址.txt，复制里面的 HTTPS 地址，通常以 -3000.app.github.dev 结尾。两部手机都在新的 Safari 标签页打开这个地址。如果 GitHub 提示即将访问转发端口，确认地址后点 Continue。不要在内嵌预览框里登录。
7. 两人各自粘贴自己的口令，点「进入小岛」。一人选「创建小岛 → 出发上岛」，把左上角六位房间码给另一人。另一人选「加入小岛」，填六位码，首次不用填个人回岛密钥，点「出发上岛」。双方都显示 **2/2** 后试着走动或存取物品。声音默认关闭，轻点右上角音符开启。

## 保存与下次进入

- 两把口令各绑定一个角色，同一口令在另一台设备登录并回岛会接管原角色。请分别保存自己的口令及房间码。正常重访点「继续回岛」。换手机时，用原来的 A 或 B 口令，再选「加入小岛」并填房间码。不要重新创建 Codespace。
- 试玩完成，点游戏左上角房间码 → **下载全岛备份** → Safari「下载」，在「文件」App 的「下载项」内保存 .sqlite 文件。它包含两人的存档，需妥善保管。只要库内有房间就会在启动或下一次分钟检查时尝试首次备份，此后约每 6 小时一次，自动和手动快照合计留最近 14 份。同盘快照无法抵御整个空间被删除。
- 在 Ports 把 3000 改回 **Private**，再去 [我的 Codespaces](https://github.com/codespaces) 找到对应空间，点 **… → Stop codespace** 停止计算用量。存储仍占额度，闲置空间有保留期限，注意 GitHub 的删除提醒。不要点 Delete。
- 下次点同一空间名称恢复，等待自动启动，检查 3000 的可见性，再打开原网址。Codespaces 适合短期开发试玩，空间休眠或额度耗尽时两人都会断开。新空间默认是空岛，不会自动从别处迁移数据。
- 恢复下载的备份时先停游戏服务，保留原数据目录，使用空目录，将备份作为 island.sqlite 放回。不要混入旧的 -wal 或 -shm。继续使用原 A/B 顺序。备份不含登录口令。

## 其他部署路径

- **自有服务器**可使用 Docker Compose。复制 .env.example 为 .env，分别填写两个不同的随机口令（建议 32 位随机字符，最少 16 位）。执行 `docker compose up -d --build`。使用 HTTPS 反向代理转发到 127.0.0.1:3000，同时支持 WebSocket 及长轮询。生产登录 Cookie 要求 HTTPS。命名卷 island-data 挂载到 /data，不要带 -v 删除卷。只运行一个实例。GET /health 用于探活，/backup 需要登录。
- **Render** 的 render.yaml 预设 Docker、Starter 和 1 GB 持久盘。此方案涉及付费，未开通。免费层的临时文件系统不适合保存 SQLite。实时价格和可用地区需在 [官方页面](https://render.com/pricing) 核对。选择付费之前需另行确认。
