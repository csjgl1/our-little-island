# 我们的岛屿 · Our Little Island

两个人共用一座岛、一间餐厅和一个钱袋。一个人出门钓鱼时，另一个人可以用仓库里的番茄开店。支持单人先玩，伴侣随时加入。v0.2「月潮秘境」加入一座有四个场景的双人洞窟。点上方航海手记可查看十项共享任务，点东边月潮洞可直接开始冒险。

**[两部 iPhone 试玩入口与逐步说明](PLAYTEST.md)**

[双人实机截图](docs/MOON_TIDE.md)

![标题](docs/moon-landing.webp)
![双瀑前庭](docs/moon-falls02.webp)

## 启动

需要 Node.js 24、npm 和可持久写入的磁盘。项目直接运行 Node 支持的 TypeScript，使用内置 SQLite。克隆后在仓库根目录执行以下命令。

```sh
git switch feature/moon-tide-v02
npm ci
npm run build
npm start
```

在电脑打开 http://localhost:3000 。开发时也可运行 `npm run dev`，它先编译再启动。修改客户端后重新构建并刷新，修改服务端后重启。未配置个人口令时仅监听本机 127.0.0.1，`PORT` 改端口，`DATA_DIR` 改存档目录。浏览器需要支持 Canvas、本地存储及简体中文字体。点右上角音符开启声音。

## 两部手机一起玩

请按 [手机试玩指南](PLAYTEST.md) 登录。生产环境要求两把不同的随机口令，使用同一 HTTPS 网址和不同的角色位。

| 去哪里 | 怎么玩 |
| --- | --- |
| 地图 | 点击地面走路，点击设施自动前往互动。也可拖动摇杆，或用 WASD / 方向键移动、E / 空格互动。B 开背包，Esc 关闭。 |
| 左侧农场、果树 | 点空地播种，再点浇水，22 秒后收获。点果树捡木材。背包里两个番茄可制酱。 |
| 南侧码头、东侧企鹅 | 抛竿后等提示，再点收竿。鱼、木材和稀有物可卖给企鹅。 |
| 中间木箱、红顶餐厅 | 木箱存取食材。接单后指针进绿色区操作三次。上菜先扣个人食材，再扣公仓。升级灶台解锁菜谱。 |
| 蓝顶小屋 | 选择商品再点空位购买，或点已摆放的家具再点空位搬动。可换地板、扩建。 |
| 右侧爱心 | 换装、靠近后做双人动作，合影可下载 PNG。 |

![隔岸传火](docs/moon-relay02.webp)

## 测试

```sh
npm run build
npm test
CHROMIUM=/usr/bin/chromium npm run test:browser
CHROMIUM=/usr/bin/chromium npm run test:cave
CHROMIUM=/usr/bin/chromium node tests/mobile.mjs
```

浏览器测试需要已安装 Chromium，其他系统把 CHROMIUM 设置为可执行文件路径。联机与触控测试分别启动临时端口和独立数据库，浏览器截图写入 work/。联机测试会终止自己启动的服务子进程再重启，以验证提交到 SQLite 的状态。结果和未测范围见 [开发状态](DEVELOPMENT_STATUS.md)。

## 自托管部署

适合私人双人使用。选择一台已有的 Linux 主机，安装 Node.js 24、npm、Caddy 和可选的 sqlite3。将仓库放入 /srv/island，先执行上面的安装及构建步骤。确认 `command -v node` 与下方路径一致。创建专用低权限系统用户 island，授予项目只读权限，确保可读 dist、node_modules、server 和 shared。

按 .env.example 在 /etc/island.env 填写两个独立的随机口令，设为仅 root 可读。建立 /etc/systemd/system/island.service 文件。

```ini
[Unit]
Description=Our Little Island
After=network.target

[Service]
User=island
WorkingDirectory=/srv/island
Environment=NODE_ENV=production
EnvironmentFile=/etc/island.env
Environment=PORT=3000
Environment=DATA_DIR=/var/lib/island
StateDirectory=island
ExecStart=/usr/bin/node server/main.ts
Restart=on-failure
NoNewPrivileges=true
UMask=0077

[Install]
WantedBy=multi-user.target
```

将自己的域名指向主机，在 Caddyfile 中替换示例域名。Caddy 默认转发 WebSocket 升级和长轮询。应用和 Socket.IO 需要同源，并部署在根路径。

```caddyfile
island.example.org {
    reverse_proxy 127.0.0.1:3000
}
```

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now island
sudo systemctl reload caddy
curl -fsS http://127.0.0.1:3000/health
curl -fsS https://island.example.org/health
```

防火墙仅对外开放必要的管理端口和 80/443，关闭公网直连 3000。用受限 VPN 或反向代理访问控制限制为两位玩家，确保其支持 WebSocket。当前没有面向陌生人的注册、建岛配额和防滥用体系。不要把存档放进 dist，不要多进程运行或使用临时磁盘。只提供静态文件的 GitHub Pages 无法运行游戏后端。

默认库为 data/island.sqlite，示例服务使用 /var/lib/island/island.sqlite。WAL 模式在线备份示例为 `sudo -u island sqlite3 /var/lib/island/island.sqlite ".backup '/var/lib/island/backup.sqlite'"`。将备份转移到受保护的独立存储。恢复前停止服务并完整保留旧目录，将备份还原到空目录并命名为 island.sqlite，检查所属用户再启动。更新版本前备份，构建后重启服务，检查健康接口、两端回岛和共享金币。

## 设计与维护

[游戏设计](GAME_DESIGN.md) · [美术规范](ART_DIRECTION.md) · [路线图](ROADMAP.md) · [开发规范](AGENTS.md)
