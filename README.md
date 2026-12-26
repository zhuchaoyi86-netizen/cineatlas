# CineAtlas 世界电影地图

[打开地图](https://cineatlas-world.pages.dev/) · [从《重庆森林》开始](https://cineatlas-world.pages.dev/?view=movie&id=tt0109424) · [影史脉络](https://cineatlas-world.pages.dev/?view=history) · [个人作品集](https://zhuchaoyi86-netizen.github.io/#/work/cineatlas)

想沿着一部电影找下一部？从导演所在的城市出发，切换年代与流派，再沿着有出处的创作影响、合作记录和评论对读继续探索。

![电影地图预览](preview.jpg)

## 公开版

本仓库包含静态前端、SQLite 片库和 Python 导出脚本。60 位导演、283 部电影与 283 条短评通过影片 ID 关联。静态版将收藏与观影记录保存在当前浏览器，账号同步仅在主站提供。云端服务和用户数据不在此仓库中。

在项目根目录运行 `python3 -m http.server 8146 --bind 127.0.0.1`，打开 http://127.0.0.1:8146/ 。基础片库可在本机浏览，精细地图瓦片需要网络。

## 影史脉络

- 从顶部「影史脉络」进入，或从导演、流派和影片档案进入「关系图」。也可以在网址末尾加 `?view=history`，例如 `?view=history&film=tt0109424` 直接打开《重庆森林》的关系图。
- 在导演、作品、流派之间切换。点击连线标签读解读，点击外围节点继续探索，点击中央节点打开档案。标签上的数字表示还有其他解读。手机上向下滚动可查看完整解读和两地地图。
- 「影史路径」收录 6 条创作影响路径、10 条主题选片线路。42 条带有资料来源的记录涉及 31 位导演，包含 20 条影响线索、20 条交流合作和 2 条评论对读。箭头指示影响的方向，具体依据见随附解读和原文。流派视图按照导演分类归组，关系只涉及列出的作者或影片。虚线表示对读，也会按主题、年代或导演匹配片库作品，不能据此推断直接影响。
- 节点年份对应所示作品。时间轴高亮解读中涉及的影片年代。点年代可以切换中心作品并浏览同期作品，外围保留跨年代联系。点播放依次浏览有入选作品的年代。点解读中的年份，可直接展开该作品。
- 点小地图的城市或「定位」可在世界地图上查看导演和对应年代，作品排在最前。点左上角返回可回到上一步，关闭关系图或按 Esc 则返回进入前的地图。

## 浏览地图

- 在电脑上拖动地图、滚轮缩放或双击放大。在手机上拖动、双指缩放。地图有边界，点右侧准星回到初始视角。
- 悬停在头像上可以预览代表作。在电脑上用肖像左上方的箭头、键盘左右键切换导演。地图本身获得焦点后，方向键改为平移地图。在手机上左右滑动底部人物卡片即可换导演。
- 点开导演档案后，横向拖动海报，或用箭头浏览。在影片详情里点返回，会回到之前的浏览位置。下方还有按首映年份排列的作品年表。
- 如果系统启用了“减少动态效果”，网站会关闭惯性和过渡动画。

## 使用方法

- 点导演头像打开卡片，点卡片大图或“全部”进入作品年表。选中头像右上角的数字表示附近还有其他导演，再次点击查看名单。
- 点击代表作海报查看作品。每一部入选电影均附有原创观影笔记。
- 顶部按地区、流派和主题筛选。下方选择年代，再点一次取消，播放按钮会依次切换有匹配作品的年代。
- 在“电影片库”查看导演、电影或流派专题。搜索支持中文和英文片名、导演名、年份和风格。Mac 快捷键为 ⌘ K。
- 排行榜沿用地图筛选，点“清除筛选”可查看整个片库。登录主站后可跨设备同步收藏。

## 内容与维护

SQLite 数据库位于 `database/cineatlas.sqlite`。电影数据、主题标签、短评、线路和导演关系分表维护。可用 DB Browser for SQLite 查看和编辑，`catalog` 是便于查询的影片汇总视图。前端读取数据库导出的静态文件，离线可用，无需启动数据库服务。

例如可在网站根目录查询 1950 年代的日本电影。

```sh
sqlite3 database/cineatlas.sqlite "SELECT year,title,director,score FROM catalog WHERE country='日本' AND year BETWEEN 1950 AND 1959 ORDER BY year"
```

更新数据后，在网站根目录运行 `python3 database/export.py`，验证引用和图片并重新生成 data.js、notes.js。请先备份数据库，直接编辑生成文件的内容会在下一次导出时被替换。影片与笔记以 IMDb 编号关联。新增导演在 directors 表末尾追加，保持 i 连续并添加对应 assets/d编号.jpg。导演卡片按作品插入顺序推荐，年表按年代排。请只导入可信的纯文本资料。

关系表 connections 的 kind 字段区分 influence、exchange、parallel。film 引用主要影片，companion 可选，用于关联另一位导演的影片。两部电影均需与关系中的导演匹配。

页面入口为 index.html，app.js 处理地图与片库，guide.js 处理检索、影史路径和个人影评，history.js 处理交互关系图及其与地图、年代的联动，motion.js 依照 React Bits 的 BlurText 与 FadeContent 效果改写为浏览器原生动画，授权见 assets/react-bits-LICENSE.md。样式位于 style.css、cinema.css、studio.css、edition.css、screen.css 和 sync.css。

片库选录 60 位导演的 283 部电影，时间范围为 1902 至 2024 年。本版以 IMDb 7.0 分为初筛下限，再根据导演代表作与专题需要选片。最低入选分数为 7.1 分。地点按导演的出生、成长或创作相关城市编排，单一地区标签便于浏览，未穷举跨国合拍、国籍或所有联合导演。类型与流派为编辑分类。法国新浪潮专题包含左岸派。

- 评分使用 [IMDb 非商业数据集](https://developer.imdb.com/non-commercial-datasets/)。票房使用 [Box Office Mojo](https://www.boxofficemojo.com/) 的公开全球累计票房，含重映且未按通胀调整。2026 年 12 月静态快照。早期影片可能只记录了部分市场或重映场次，227 部参与票房榜，另有 56 部因未取得可核实记录而不参与票房排名。影片详情提供对应来源链接。
- 英文片名参考 Cinemeta。海报和首页剧照来自 MetaHub，导演图片来自 [TMDB](https://www.themoviedb.org/)，图片版权归其权利人。TMDB 未参与或背书本项目。
- 四幅封面剧照对应[《随心所欲》](https://images.metahub.space/background/large/tt0056663/img)、[《花样年华》](https://images.metahub.space/background/large/tt0118694/img)、[《潜行者》](https://images.metahub.space/background/large/tt0079944/img)、[《乱》](https://images.metahub.space/background/large/tt0089881/img)。文件位于 assets/frame-影片编号.jpg，片目顺序和手机构图位置在 guide.js 的 covers 里设置。
- 世界底图使用 [Natural Earth](https://www.naturalearthdata.com/) 和 world-atlas 地理数据绘制。联网后放大时使用 MapLibre GL JS 与 [OpenFreeMap](https://openfreemap.org/) 的 OpenMapTiles、[OpenStreetMap](https://www.openstreetmap.org/copyright) 数据。网络不可用时仍可查看本地底图、导演与作品。
- 本项目用于个人学习与非商业演示。公开或商业使用前，需另行核实图片、数据的许可及地图相关要求。

