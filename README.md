# 五行地图

把吉隆坡、槟城和新山切成格子，看每一格偏金、木、水、火还是土，可以两座城并排比。

纯静态网页（约 9 MB），没有后端、没有构建步骤，也不需要密钥。要上线的只有 `public/`，做法见 [DEPLOY.md](DEPLOY.md)。

## 在自己电脑上看

```sh
npx wrangler pages dev
```

或者 `python3 -m http.server 8000 -d public`。不能直接双击 html 打开，地图要读旁边的资料文件。

## 资料的日期

上线后资料不会自己更新：

- 商业用地、地名：Overture Maps 2026-12-16 版
- 地面分类：2021 年

## 授权

资料来自别人，公开时必须保留网页里的「数据来源」文字。详细见 [DATA-LICENSES.md](DATA-LICENSES.md)。
