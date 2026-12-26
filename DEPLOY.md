# 部署说明

纯静态网站，要上线的是 `public/`（约 9 MB）。没有构建步骤、环境变量或密钥。

**上线等于公开。先得到仓库主人同意，再部署。** 仓库本身保持私人。

## 用 Cloudflare Pages

文件很小，Vercel 也放得下：导入仓库，Framework Preset 选 Other，Output Directory 填 `public`。

### 做法 A：连接 GitHub（建议，之后推 main 就会更新）

先把这个文件夹推上 GitHub 的私人仓库（已经推过就跳过）：

```sh
gh repo create wuxing-map --private --source . --push
```

然后：

1. Cloudflare 后台 → Workers & Pages → Create application → Pages → Import an existing Git repository，选这个仓库
2. Production branch 填 `main`，Framework preset 选 None
3. Build command 填 `exit 0`，Build output directory 填 `public`

### 做法 B：从电脑直接上传

```sh
npx wrangler login
npx wrangler pages project create wuxing-map --production-branch main
npx wrangler pages deploy --branch main
```

用做法 B 建的项目，以后不能改成连接 GitHub，只能另开一个。

## 上线后检查

- [ ] 三座城都打得开，并排比较也可以
- [ ] 按「我的位置」会问定位权限（要 https）
- [ ] 打开一个不存在的网址，显示「找不到这一页」，不是地图
- [ ] 手机上再开一次

## 不要做的事

- 不要压缩、格式化或重新命名 `public/` 里的资料文件，程序按原来的名字和行数读取
- 不要删掉网页里的「数据来源」，那是授权规定的文字
- 不要删 `public/404.html`，没有它，Cloudflare 会把找不到的文件都换成首页
