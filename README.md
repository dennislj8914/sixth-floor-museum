# 大埔舊墟公立學校 · 六樓童話科學館 3D 虛擬展館

本資料夾為「**大埔舊墟公立學校 — 六樓童話科學館**」3D 虛擬科學展館的完整靜態網站檔案（繁體中文／香港介面），以 **Three.js（WebGL）** 低多邊形風格建構，支援桌面電腦及手機／平板瀏覽，所有資源均自給自足，可直接部署至 **GitHub Pages**。

---

## 檔案結構

```text
site/
├── index.html                        # 網站主頁（載入畫面、HUD、觀察面板、圖鑑、手記、紙燕導覽、暫停選單）
├── README.md                         # 本說明文件及 GitHub Pages 部署步驟
└── assets/
    ├── css/
    │   └── style.css                 # 桌面與手機響應式樣式（僅使用系統字型，不外連 Google Fonts）
    ├── vendor/
    │   └── three.module.min.js       # 內置 Three.js r160 ES 模組（免外部 CDN 依賴）
    └── js/
        ├── main.js                   # 主程式、3D 場景燈光、HUD／面板控制與進度儲存（localStorage）
        ├── data.js                   # 展廳座標、S1–S5 科學站、X1–X8 探索點、21 項館藏與 4 條紙燕導覽路線
        ├── textures.js               # Canvas 真字型展板、路牌、地板、地毯與𨋢門程序貼圖
        ├── architecture.js           # 六樓升降機大堂、自動開啟木門、中央科學大堂及三大展廳建築
        ├── exhibits.js               # 泰坦巨龍（無畏龍）及全部 21 項 3D 展品（整合 5 件實物掃描 GLB 與程式化回退）與互動展板
        ├── navigation.js             # 牆壁與展櫃碰撞系統、跨廳路徑規劃與白色摺紙燕導覽控制器
        └── controls.js               # WASD／方向鍵、Q/E 轉向、Shift 加速、滑鼠拖曳、點地行走、手機虛擬搖桿
```

---

## 展館特色與功能一覽

- **入場與場景結構**：由「六樓升降機大堂（兩部升降機、6F 指示牌、紅地毯）」推開木門進入「中央科學大堂（圓形基座泰坦巨龍（無畏龍）真實化石掃描標本、頭頂方向路牌）」，並連接三大拱門展廳——**巨龍骨架廳**、**動物生態廳**及**植物溫室廳**。
- **五大科學站（S1–S5）**：
  - `S1 能源小偵探`、`S2 隔熱小專家`、`S3 水循環小工程師`、`S4 氣象小預報員`、`S5 植物小園丁`
- **八項探索任務（X1–X8）**：
  - `X1 菊石密碼`、`X2 海龜救援`、`X3 植物生長偵探`、`X4 龍骨拼圖`、`X5 光影科學家`、`X6 昆蟲探險家`、`X7 生物分類大師`、`X8 科學小記者`
- **圖鑑與手記**：共 21 項可觀察及可收藏展品（涵蓋大堂巨龍、S1–S5、X1–X8 及全部導賞站點），觀察面板包含小學生程度繁體中文簡介、小任務提示、科學小知識及標籤，收集進度自動儲存在瀏覽器。
- **紙燕導覽（4 條路線 × 3 站）**：
  1. `01 化石大探險`：三角龍骨架 → 菊石化石 → 魚龍化石
  2. `02 海龜救援隊`：蠵龜頭骨 → 蠵龜 → 海洋守護展板
  3. `03 植物生長偵探`：扶桑的葉 → 扶桑花 → 松果
  4. `04 巨龍尋蹤`：泰坦巨龍（無畏龍） → 龍蛋化石 → 龍爪化石
- **跨裝置操作**：
  - 桌面：`WASD`／方向鍵移動、`Q/E` 轉向、`Shift` 加速、滑鼠拖曳環視、點擊地面（raycast）自動行過去、點擊展品觀察、`Esc` 暫停選單（繼續、重新開始、鏡頭靈敏度、移動速度、全螢幕）。
  - 手機／平板：左下角虛擬搖桿移動、單指拖曳環視、輕觸地面行走。

---

## 本地預覽方法

因網站使用原生 ES Modules（`<script type="module">`），請透過本地靜態伺服器開啟（切勿直接雙擊 `file://` 開啟）：

```bash
cd site
python3 -m http.server 8080
```

然後於瀏覽器開啟：`http://localhost:8080`

---

## 部署到 GitHub Pages 步驟

### 方法一：直接以整個倉庫根目錄發佈（最簡單）
1. 在 GitHub 建立一個公開倉庫（例如 `sixth-floor-museum`）。
2. 將本 `site/` 資料夾內**所有檔案與 `assets/` 資料夾**推送到倉庫的 `main` 分支根目錄（確保 `index.html` 位於倉庫最頂層）：
   ```bash
   cd site
   git init
   git add .
   git commit -m "Deploy Sixth Floor Fairy-Tale Science Museum 3D site"
   git branch -M main
   git remote add origin https://github.com/<你的帳號>/<倉庫名稱>.git
   git push -u origin main
   ```
3. 進入 GitHub 倉庫頁面，開啟 **Settings → Pages**。
4. 在 **Build and deployment → Source** 選擇 **Deploy from a branch**。
5. **Branch** 選擇 `main`、資料夾選擇 `/ (root)`，按 **Save**。
6. 等待約 1–2 分鐘，頁面頂部會顯示公開網址：`https://<你的帳號>.github.io/<倉庫名稱>/`。

### 方法二：以子資料夾（`docs/`）或 GitHub Actions 發佈
- 若倉庫內同時存放專案規格與網站檔案，可將 `site/` 重新命名或複製為 `docs/`，於 **Settings → Pages** 選擇 Branch `main` 及 `/docs` 資料夾。
- 亦可使用 GitHub Actions 的 `actions/upload-pages-artifact` 將 `./site` 目錄直接發佈至 GitHub Pages。

---

## 效能與相容性
- **零外部網絡依賴**：Three.js 已內置於 `assets/vendor/`，字型全採用系統字型（PingFang／微軟正黑體／Noto Sans TC 後備），不外連 Google Fonts 或外部圖片，校內網絡與低階裝置均可快速流暢載入。
