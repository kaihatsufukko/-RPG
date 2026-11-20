# 引き継ぎ書：竹取育成RPG（Roblox）試作

## やってほしいこと
Roblox Studio で開いている「プレイス3」に試作を入れて、テストプレイで動作を確かめてほしい。
おかしな点があれば直して、ブランチにコミットしてプッシュする。

## リポジトリ
- GitHub：`kaihatsufukko/-RPG`
- ブランチ：`claude/upbeat-allen-sg5jb2`（作業はここ。プルリクエストは頼まれるまで作らない）
- まず読む：`README.md`、`docs/requirements.md`（完成形の要件定義）

## どんなゲームか
竹林で光る竹を探して切ると、キャラが生まれる。生まれたキャラを育てる。竹取物語が下敷き。
決まっていること：
- レア度の色は 白★1、青★2、緑★3、赤★4、虹★5（試作は白・青・緑だけ）
- キャラは仮（名前と見た目はあとで差し替える。`id` は保存の鍵なので変えない）
- 戦いは軽く、主役は収集と育成。見た目はデフォルメ
- Robux で直接くじは引かせない

## 今あるもの（試作）
- 竹林1つ（プレイ開始時にスクリプトが自動で生やす。普通の竹260本、光る竹は同時に9本）
- 光る竹：長押しで切るとキャラ1体。全員に見え、1人1回ずつ切れる。時間で別の場所に生え直す
- 普通の竹：切ると竹材1〜2個
- 仮キャラ10体、レベル上げ（ごはん＝竹材で経験値、連れ歩きでも経験値）
- 連れているキャラが後ろを付いてくる
- 画面：竹材と図鑑の表示、「なかま」画面、入手の演出
- 保存（DataStore）。Studio で保存が使えないときは保存なしで動く

ファイルの場所：
- `build/TaketoriPrototype.rbxlx`：Studio でそのまま開けるビルド済みファイル
- `default.project.json`：Rojo の設定（地面 `Ground` と `SpawnLocation` もここで定義）
- `src/shared/`：定義と計算（`Characters` `Rarities` `Areas` `Config` `Strings` `PetModel` など）
- `src/server/`：判定と保存（`BambooService` `CharacterService` `CompanionService` `DataService` など）
- `src/client/`：画面と演出（`Hud` `CharacterPanel` `Reveal` `BambooClient` など）
- `tests/`：Roblox の外（Lune）で動かすテスト

## プレイス3への入れ方
プレイス3にすでにあるものを消す前に、必ず本人に確認する。

方法A（いちばん簡単）：`build/TaketoriPrototype.rbxlx` を Studio で別に開き、次をコピーしてプレイス3の同じ場所に貼る。
- `ReplicatedStorage/Shared`
- `ServerScriptService/Server`
- `StarterPlayer/StarterPlayerScripts/Client`
- `Workspace/Ground` と `Workspace/SpawnLocation`

方法B：Rojo を使う。`rojo serve` を起動し、Studio の Rojo プラグインでプレイス3に同期する。

注意：
- 地面は中心が原点、上面が高さ0、大きさ360×360。スポーン地点は原点。プレイス3に元からある Baseplate や SpawnLocation と重なるなら、どちらを残すか本人に聞く
- 竹林はスポーン地点を中心に半径120の範囲に生える。最初の光る竹は (0, 0, -12)

## 確かめた範囲
- `lune run tests/logic`：抽選、レベル計算、定義データ。113項目すべて通過
- `lune run tests/smoke`：代用環境で、参加、竹を切る、入手、育成、保存、再参加まで。176項目すべて通過
- **Roblox Studio の上では一度も動かしていない**
- Roblox の機能を使うコードには型検査をかけていない（Studio のスクリプト分析に警告が出るかもしれない）

## Studio で見てほしい点
1. プレイを押して、出力ウィンドウにエラーが出ないか
2. 連れているキャラがなめらかに付いてくるか（`CompanionService` の AlignPosition／AlignOrientation。物理はテストできていない）
3. 画面の配置。特にスマホ表示（デバイスのエミュレーターで確認）。「なかま」ボタンがジャンプボタンと重ならないか
4. 夕暮れの明るさと、光る竹の見つけやすさ（`WorldBuilder` の Lighting 設定）
5. 長押しの操作（ProximityPrompt）が、普通の竹と光る竹で取り違えなく出るか
6. 切った光る竹が、自分の画面でだけ切り株になるか（2人でテストすると分かる）

## 知っておくこと
- 竹には当たり判定がない（すり抜ける）。密な竹林で歩きやすくし、カメラが引っかからないようにするため
- 開いた直後は地面とスポーン地点しか見えない。竹はプレイ開始時に生える
- 保存を試すには、プレイスを Roblox に公開し、ゲーム設定で Studio の API サービスへのアクセスを有効にする
- 絆のかけら（同じキャラの重複）は数えるだけで、使い道はまだない
- 調整したい数値は `src/shared/Config.luau` にまとめてある
- コードを直したら `rojo build -o build/TaketoriPrototype.rbxlx` でビルドし直し、テストを2つとも通してからコミットする（使った版：Rojo 7.7.1、Lune 0.11.1）

## 試作に入れていないもの
成長段階（見た目の変化）、冒険と関門、屋敷、交換、課金、物語、赤と虹の竹、
同時書き込みを防ぐ保存の仕組み、効果音。

## まだ決まっていないこと
題名、交換を入れる時期、制作体制（3Dモデル、絵、音を誰が作るか）。

## 本人の好み
返事は短く。日本語で。
