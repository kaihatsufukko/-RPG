--!nocheck
-- ゲームのコードを通しで動かすテスト。
-- 準備： rojo build -o build/TaketoriPrototype.rbxlx
-- 実行： lune run tests/smoke [place ファイルのパス]

local process = require("@lune/process")
local roblox = require("@lune/roblox")

local Harness = require("./harness")

local PLACE = process.args[1] or "build/TaketoriPrototype.rbxlx"

local Vector3 = roblox.Vector3

local passed = 0
local function check(condition, message)
	if not condition then
		error("FAIL: " .. message, 2)
	end
	passed += 1
end

-- 動かしたコードの中でエラーが出ていないこと
local function checkClean(world, label)
	if #world.errors > 0 then
		error(`FAIL: {label} の途中でエラー:\n{table.concat(world.errors, "\n")}`, 2)
	end
	passed += 1
end

local function count(dictionary)
	local n = 0
	for _ in dictionary do
		n += 1
	end
	return n
end

-- 世界を作り、サーバーを起動する
local function startServer(options)
	local world = Harness.new(PLACE, options)
	local game = world.game
	world.shared = game:GetService("ReplicatedStorage").Shared
	world.serverScript = game:GetService("ServerScriptService").Server
	world.clientScript = game:GetService("StarterPlayer").StarterPlayerScripts.Client
	world.run(world.serverScript)
	world.advance(0.1)
	world.workspace = game:GetService("Workspace")
	world.remotes = game:GetService("ReplicatedStorage"):FindFirstChild("Remotes")
	world.Config = world.require(world.shared.Config)
	world.Characters = world.require(world.shared.Characters)
	world.DataService = world.require(world.serverScript.DataService)
	return world
end

local function join(world, userId, position)
	local player = world.addPlayer(userId, "Player" .. userId)
	world.advance(0.5)
	if not world.kicked[player] then
		world.spawnCharacter(player, position or Vector3.new(0, 3, 0))
		world.advance(0.1)
	end
	return player
end

local function startClient(world, player)
	world.setLocalPlayer(player)
	world.run(world.clientScript)
	world.advance(0.5)
	return player.PlayerGui:FindFirstChild("TaketoriGui")
end

local function glowModels(world)
	return world.workspace.Bamboo.Glowing:GetChildren()
end

local function moveTo(world, player, position)
	local character = world.characters[player]
	character.HumanoidRootPart.CFrame = roblox.CFrame.new(position)
end

-- 竹のそばへ行き、長押しを終えたことにする
local function trigger(world, player, prompt)
	local service = world.game:GetService("ProximityPromptService")
	world.signal(service, "PromptTriggered"):Fire(prompt, player)
	world.advance(0.1)
end

local function cutGlow(world, player, model)
	local glow = model.Glow
	moveTo(world, player, glow.CFrame.Position + Vector3.new(2, 0, 0))
	trigger(world, player, glow:FindFirstChildOfClass("ProximityPrompt"))
end

local function tap(world, button)
	world.signal(button, "Activated"):Fire()
	world.advance(0.3)
end

local function data(world, player)
	local profile = world.DataService.get(player)
	return if profile then profile.data else nil
end

---------------------------------------------------------------------
-- 1. 起動：竹林ができている
---------------------------------------------------------------------
do
	local world = startServer({})
	checkClean(world, "サーバー起動")

	local config = world.Config
	local bamboo = world.workspace:FindFirstChild("Bamboo")
	check(bamboo ~= nil, "Bamboo フォルダがある")
	check(#bamboo.Normal:GetChildren() == config.Grove.NormalCount, "普通の竹が設定どおりの数だけ生えている")
	check(#glowModels(world) == config.Glow.ActiveCount + 1, "光る竹は同時数＋最初の1本")
	check(world.workspace:FindFirstChild("Companions") ~= nil, "Companions フォルダがある")
	check(world.game:GetService("Lighting"):FindFirstChildOfClass("Atmosphere") ~= nil, "霧の設定がある")
	check(world.remotes ~= nil and #world.remotes:GetChildren() == 6, "通信口が6つある")

	-- 竹は空き地の外にあり、互いに離れている
	local positions = {}
	for _, model in bamboo.Normal:GetChildren() do
		table.insert(positions, model.Stump.CFrame.Position)
	end
	local tooClose, inClearing, outside = 0, 0, 0
	for i, a in positions do
		local flat = Vector3.new(a.X, 0, a.Z)
		if flat.Magnitude < config.Grove.ClearingRadius - 0.01 then
			inClearing += 1
		end
		if flat.Magnitude > config.Grove.Radius + 0.01 then
			outside += 1
		end
		for j = i + 1, #positions do
			local b = positions[j]
			if (Vector3.new(b.X, 0, b.Z) - flat).Magnitude < config.Grove.MinSpacing - 0.01 then
				tooClose += 1
			end
		end
	end
	check(tooClose == 0, "普通の竹どうしは近すぎない")
	check(inClearing == 0, "スポーン地点まわりの空き地に普通の竹はない")
	check(outside == 0, "竹は竹林の範囲に収まっている")

	-- 最初の竹はスポーン地点の正面にある
	local starter = nil
	for _, model in glowModels(world) do
		local p = model.Glow.CFrame.Position
		if math.abs(p.X) < 0.01 and math.abs(p.Z + 12) < 0.01 then
			starter = model
		end
	end
	check(starter ~= nil, "最初の光る竹がスポーン地点の正面にある")
	check(starter:GetAttribute("Rarity") == 1, "最初の光る竹は白")
	check(starter:HasTag("GlowingBamboo"), "光る竹に目印が付いている")
	for _, model in glowModels(world) do
		local rarity = model:GetAttribute("Rarity")
		check(rarity >= 1 and rarity <= 3, "試作で生える光る竹は白・青・緑だけ")
		check(model.Glow:FindFirstChildOfClass("ProximityPrompt") ~= nil, "光る竹に切る操作が付いている")
		check(model.Glow:FindFirstChildOfClass("PointLight") ~= nil, "光る竹が光っている")
	end

	-------------------------------------------------------------------
	-- 2. 参加：最初の状態と画面
	-------------------------------------------------------------------
	local player = join(world, 1001)
	checkClean(world, "参加")
	local save = data(world, player)
	check(save ~= nil, "参加するとデータが用意される")
	check(save.bamboo == 0 and count(save.characters) == 0 and save.equipped == nil, "初回は何も持っていない")

	local gui = startClient(world, player)
	checkClean(world, "クライアント起動")
	check(gui ~= nil, "画面が作られる")
	local hud = gui.Hud
	local labels = {}
	for _, child in hud:GetChildren() do
		if child:IsA("TextLabel") then
			table.insert(labels, child.Text)
		end
	end
	table.sort(labels)
	check(labels[1] == "図鑑 0/10" and labels[2] == "竹材 0", "上部の表示：竹材0、図鑑0/10（実際: " .. table.concat(labels, ", ") .. "）")
	check(gui.Hint.Visible == true, "最初は案内が出ている")
	check(gui.SaveOff.Visible == false, "保存できるときは注意書きを出さない")
	check(gui.CharacterPanel.Visible == false, "なかま画面は閉じている")
	local list = gui.CharacterPanel.List
	local rows = {}
	for _, child in list:GetChildren() do
		if child:IsA("Frame") then
			rows[child.Name] = child
		end
	end
	check(count(rows) == 10, "なかま画面に10体ぶんの行がある")

	local guiService = world.game:GetService("GuiService")
	tap(world, gui.OpenPanel)
	check(gui.CharacterPanel.Visible == true, "ボタンでなかま画面が開く")
	check(guiService.TouchControlsEnabled == false, "開いている間はスマホの操作ボタンを隠す")
	tap(world, gui.OpenPanel)
	check(gui.CharacterPanel.Visible == false, "もう一度押すと閉じる")
	check(guiService.TouchControlsEnabled == true, "閉じたらスマホの操作ボタンを戻す")

	-------------------------------------------------------------------
	-- 3. 光る竹を切る：キャラが生まれる
	-------------------------------------------------------------------
	cutGlow(world, player, starter)
	checkClean(world, "光る竹を切る")
	check(count(save.characters) == 1, "キャラが1体増える")
	local firstId = next(save.characters)
	local firstDef = world.Characters.byId[firstId]
	check(firstDef ~= nil and firstDef.rarity == 1, "白い竹からは★1のキャラが出る")
	check(save.characters[firstId].level == 1 and save.characters[firstId].exp == 0, "生まれたては Lv1")
	check(save.equipped == firstId, "最初の1体は自動で連れていく")
	check(save.stats.glowingCut == 1, "切った回数が記録される")

	local pet = world.workspace.Companions:FindFirstChild(firstId)
	check(pet ~= nil, "連れているキャラが世界に現れる")
	check(pet.PrimaryPart ~= nil and world.networkOwners[pet.PrimaryPart] == player, "キャラの動きは持ち主が受け持つ")
	check(pet.PrimaryPart.NameTag.Label.Text == firstDef.name .. "  Lv 1", "名札に名前とレベルが出る")
	check(world.characters[player].HumanoidRootPart:FindFirstChild("CompanionFollow") ~= nil, "プレイヤーに追従用の目印が付く")

	check(gui.Reveal.Visible == true, "入手の演出が出る")
	local revealTexts = {}
	for _, child in gui.Reveal:GetChildren() do
		if child:IsA("TextLabel") then
			revealTexts[child.Text] = true
		end
	end
	check(revealTexts[firstDef.name] and revealTexts["あたらしいなかま！"], "演出に名前と「あたらしいなかま！」が出る")
	check(gui.Hint.Visible == false, "1体入手したら案内は消える")
	world.advance(3)
	check(gui.Reveal.Visible == false, "演出は数秒で閉じる")

	-- 自分の画面では切り株になる
	check(starter.Glow.Transparency == 1 and starter.Stalk.Transparency == 1, "切った竹は自分の画面で消える")
	check(starter.Stump.Transparency == 0, "切り株は残る")
	check(starter.Glow:FindFirstChildOfClass("ProximityPrompt").Enabled == false, "切った竹はもう切れない表示になる")
	check(starter.Glow:FindFirstChildOfClass("PointLight").Enabled == false, "切った竹は光らなくなる")

	-- 同じ竹は2回切れない
	cutGlow(world, player, starter)
	check(count(save.characters) == 1 and save.characters[firstId].shards == 0 and save.stats.glowingCut == 1, "同じ竹は1人1回だけ")

	-- 遠くからは切れない
	local other = nil
	for _, model in glowModels(world) do
		if model ~= starter then
			other = model
			break
		end
	end
	moveTo(world, player, Vector3.new(0, 3, 0))
	trigger(world, player, other.Glow:FindFirstChildOfClass("ProximityPrompt"))
	check(save.stats.glowingCut == 1, "離れた場所からは切れない")

	-- 近づけば切れる。残りを全部切る。
	for _, model in glowModels(world) do
		if model ~= starter then
			cutGlow(world, player, model)
		end
	end
	checkClean(world, "光る竹を全部切る")
	check(save.stats.glowingCut == world.Config.Glow.ActiveCount + 1, "全部の光る竹を1回ずつ切れた")
	local owned, shards = 0, 0
	for id, state in save.characters do
		owned += 1
		shards += state.shards
		check(world.Characters.byId[id] ~= nil, "持っているのは定義にあるキャラ")
	end
	check(owned + shards == save.stats.glowingCut, "切った数＝新しいキャラ＋絆のかけら")
	check(save.equipped == firstId, "連れているキャラは勝手に変わらない")

	-------------------------------------------------------------------
	-- 4. 光る竹の生え直し
	-------------------------------------------------------------------
	local oldIds = {}
	for _, model in glowModels(world) do
		oldIds[model:GetAttribute("BambooId")] = true
	end
	world.advance(world.Config.Glow.RegrowAfterAllCutSeconds + 3)
	checkClean(world, "生え直し")
	local fresh = glowModels(world)
	check(#fresh == world.Config.Glow.ActiveCount + 1, "生え直したあとも本数は同じ")
	local reused, starterBack, positionsSeen, overlap = 0, false, {}, 0
	for _, model in fresh do
		if oldIds[model:GetAttribute("BambooId")] then
			reused += 1
		end
		local p = model.Glow.CFrame.Position
		if math.abs(p.X) < 0.01 and math.abs(p.Z + 12) < 0.01 then
			starterBack = true
		end
		local key = string.format("%.2f,%.2f", p.X, p.Z)
		if positionsSeen[key] then
			overlap += 1
		end
		positionsSeen[key] = true
		check(model.Glow.Transparency == 0 and model.Glow:FindFirstChildOfClass("ProximityPrompt").Enabled, "新しい竹は光っていて切れる")
	end
	check(reused == 0, "全員が切り終えた竹は、しばらくすると新しい竹に入れ替わる")
	check(starterBack, "最初の竹は同じ場所に生え直す")
	check(overlap == 0, "同じ場所に2本生えない")

	-- 新しい竹はまた切れる
	local before = save.stats.glowingCut
	cutGlow(world, player, fresh[1])
	check(save.stats.glowingCut == before + 1, "生え直した竹は切れる")

	-- 誰も切らなくても、寿命で入れ替わる
	local idsBefore = {}
	for _, model in glowModels(world) do
		idsBefore[model:GetAttribute("BambooId")] = true
	end
	world.advance(world.Config.Glow.LifetimeSeconds + 3)
	local stillThere = 0
	for _, model in glowModels(world) do
		if idsBefore[model:GetAttribute("BambooId")] then
			stillThere += 1
		end
	end
	check(stillThere == 0 and #glowModels(world) == world.Config.Glow.ActiveCount + 1, "寿命が来た竹は入れ替わる")
	checkClean(world, "寿命での入れ替え")

	-------------------------------------------------------------------
	-- 5. 普通の竹：竹材がもらえて、生え直す
	-------------------------------------------------------------------
	local normal = world.workspace.Bamboo.Normal:GetChildren()[1]
	local normalPrompt = normal.Stump:FindFirstChildOfClass("ProximityPrompt")
	moveTo(world, player, Vector3.new(0, 3, 0))
	trigger(world, player, normalPrompt)
	check(save.bamboo == 0, "普通の竹も離れていると切れない")

	moveTo(world, player, normal.Stump.CFrame.Position + Vector3.new(2, 0, 0))
	trigger(world, player, normalPrompt)
	check(save.bamboo >= 1 and save.bamboo <= 2, "普通の竹を切ると竹材が1〜2もらえる")
	check(normal.Stalk.Transparency == 1 and normal.Leaves.Transparency == 1 and normalPrompt.Enabled == false, "切った竹は消える")
	local afterFirst = save.bamboo
	trigger(world, player, normalPrompt)
	check(save.bamboo == afterFirst, "生え直すまでは切れない")
	world.advance(world.Config.Normal.RegrowSeconds + 1)
	check(normal.Stalk.Transparency == 0 and normalPrompt.Enabled == true, "しばらくすると生え直す")
	trigger(world, player, normalPrompt)
	check(save.bamboo > afterFirst, "生え直した竹はまた切れる")
	checkClean(world, "普通の竹")

	-- 竹材をためる
	for _, model in world.workspace.Bamboo.Normal:GetChildren() do
		if save.bamboo >= 40 then
			break
		end
		local prompt = model.Stump:FindFirstChildOfClass("ProximityPrompt")
		if prompt.Enabled then
			moveTo(world, player, model.Stump.CFrame.Position + Vector3.new(2, 0, 0))
			trigger(world, player, prompt)
		end
	end
	check(save.bamboo >= 40, "竹材を40以上ためられる")
	local hudText = ""
	for _, child in hud:GetChildren() do
		if child:IsA("TextLabel") and string.find(child.Text, "竹材") then
			hudText = child.Text
		end
	end
	check(hudText == "竹材 " .. save.bamboo, "画面の竹材の数が実際と合っている")

	-------------------------------------------------------------------
	-- 6. 育成：ごはんと連れ歩き
	-------------------------------------------------------------------
	local row = rows[firstId]
	local buttons = {}
	for _, child in row:GetChildren() do
		if child:IsA("TextButton") then
			buttons[child.Text] = child
		end
	end
	check(buttons["はずす"] ~= nil and buttons["ごはん\n×1"] ~= nil and buttons["ごはん\n×10"] ~= nil, "持っているキャラの行に3つのボタンがある")

	local state = save.characters[firstId]
	local bambooBefore, levelBefore, expBefore = save.bamboo, state.level, state.exp
	tap(world, buttons["ごはん\n×1"])
	check(save.bamboo == bambooBefore - 1, "ごはん×1 で竹材が1減る")
	check(state.level > levelBefore or state.exp == expBefore + world.Config.ExpPerBamboo, "ごはん×1 で経験値が増える")

	bambooBefore = save.bamboo
	tap(world, buttons["ごはん\n×10"])
	check(save.bamboo == bambooBefore - 10, "ごはん×10 で竹材が10減る")
	check(state.level >= 3, "ごはんでレベルが上がる（実際: Lv " .. state.level .. "）")
	check(pet.PrimaryPart.NameTag.Label.Text == firstDef.name .. "  Lv " .. state.level, "レベルが上がると名札も変わる")
	check(world.scales[pet] ~= nil and world.scales[pet] > 0.85, "レベルが上がると少し大きくなる")
	checkClean(world, "ごはん")

	-- 行の表示
	local statsText = ""
	for _, child in row:GetChildren() do
		if child:IsA("TextLabel") and string.find(child.Text, "Lv") then
			statsText = child.Text
		end
	end
	check(string.find(statsText, "Lv " .. state.level, 1, true) ~= nil, "なかま画面のレベル表示が合っている（実際: " .. statsText .. "）")

	-- おかしな要求は無視される
	local feed = world.remotes.Feed
	local equip = world.remotes.Equip
	local snapshot = { bamboo = save.bamboo, level = state.level, exp = state.exp }
	for _, args in { { "nope", 1 }, { firstId, -5 }, { firstId, 0 }, { firstId, 0 / 0 }, { firstId, "x" }, { 123, 1 }, { firstId }, {} } do
		feed:FireServer(table.unpack(args))
		world.advance(0.3)
	end
	-- （経験値は連れ歩きでも増えるので、竹材が減っていないことで確かめる）
	check(save.bamboo == snapshot.bamboo, "おかしなごはん要求では竹材が減らない")
	for _, args in { { "c999" }, { 5 }, { {} }, {} } do
		equip:FireServer(table.unpack(args))
		world.advance(0.3)
	end
	check(save.equipped == firstId, "持っていないキャラは連れていけない")
	checkClean(world, "おかしな要求")

	-- 持っている以上の竹材は使えない
	feed:FireServer(firstId, 1e9)
	world.advance(0.3)
	check(save.bamboo >= 0 and save.bamboo == math.max(0, snapshot.bamboo - 100), "1回の上限（100）までしか使われず、竹材は負にならない")

	-- 連打は間引かれる
	local bambooNow = save.bamboo
	if bambooNow >= 3 then
		feed:FireServer(firstId, 1)
		feed:FireServer(firstId, 1)
		feed:FireServer(firstId, 1)
		world.advance(0.3)
		check(save.bamboo == bambooNow - 1, "同時に来た要求は1つだけ通る")
	end

	-- 連れ歩きで経験値が入る
	local levelNow, expNow = state.level, state.exp
	world.advance(world.Config.CompanionTickSeconds + 0.5)
	check(state.level > levelNow or state.exp >= expNow + world.Config.CompanionExpPerTick, "連れ歩いていると経験値が入る")

	-- はずす／つれていく
	tap(world, buttons["はずす"])
	check(save.equipped == nil, "はずすと連れていない状態になる")
	check(world.workspace.Companions:FindFirstChild(firstId) == nil, "はずすとキャラが世界から消える")
	local levelIdle, expIdle = state.level, state.exp
	world.advance(world.Config.CompanionTickSeconds * 2)
	check(state.level == levelIdle and state.exp == expIdle, "連れていないキャラには経験値が入らない")
	local equipButton = nil
	for _, child in row:GetChildren() do
		if child:IsA("TextButton") and child.Text == "つれていく" then
			equipButton = child
		end
	end
	check(equipButton ~= nil, "はずしたあとはボタンが「つれていく」になる")
	tap(world, equipButton)
	check(save.equipped == firstId and world.workspace.Companions:FindFirstChild(firstId) ~= nil, "つれていくで戻る")
	checkClean(world, "連れ歩きの切り替え")

	-- やられて復活しても付いてくる
	world.despawnCharacter(player)
	world.advance(0.1)
	check(world.workspace.Companions:FindFirstChild(firstId) == nil, "キャラクターが消えると連れているキャラも消える")
	world.spawnCharacter(player, Vector3.new(0, 3, 0))
	world.advance(0.2)
	check(world.workspace.Companions:FindFirstChild(firstId) ~= nil, "復活すると連れているキャラも戻る")
	checkClean(world, "復活")

	-------------------------------------------------------------------
	-- 7. 保存と再参加
	-------------------------------------------------------------------
	world.advance(world.Config.AutosaveSeconds + 1)
	check(world.store.setCalls >= 1, "一定時間ごとに自動保存される")

	local expected = {
		bamboo = save.bamboo,
		owned = count(save.characters),
		level = state.level,
		exp = state.exp,
		equipped = save.equipped,
		glowingCut = save.stats.glowingCut,
	}
	world.removePlayer(player)
	world.advance(1)
	checkClean(world, "退出")
	check(world.DataService.get(player) == nil, "退出するとデータを手放す")
	check(#world.workspace.Companions:GetChildren() == 0, "退出すると連れているキャラも消える")
	local stored = world.store.data["player_1001"]
	check(stored ~= nil and stored.bamboo == expected.bamboo and stored.version == 1, "退出時に保存される")

	world.setLocalPlayer(nil)
	local again = join(world, 1001)
	local loaded = data(world, again)
	check(loaded ~= nil, "再参加でデータが読み込まれる")
	check(loaded.bamboo == expected.bamboo, "竹材が引き継がれる")
	check(count(loaded.characters) == expected.owned, "キャラが引き継がれる")
	check(loaded.characters[firstId].level == expected.level and loaded.characters[firstId].exp == expected.exp, "レベルと経験値が引き継がれる")
	check(loaded.equipped == expected.equipped, "連れているキャラが引き継がれる")
	check(loaded.stats.glowingCut == expected.glowingCut, "切った回数が引き継がれる")
	check(world.workspace.Companions:FindFirstChild(firstId) ~= nil, "再参加すると連れているキャラが現れる")
	checkClean(world, "再参加")

	-- サーバー終了時にも保存される
	local setsBefore = world.store.setCalls
	loaded.bamboo += 7
	world.close()
	check(world.store.setCalls > setsBefore and world.store.data["player_1001"].bamboo == loaded.bamboo, "サーバー終了時に保存される")
	checkClean(world, "サーバー終了")
end

---------------------------------------------------------------------
-- 8. 途中参加：すでに切った竹は切り株で見える／2人で1回ずつ切れる
---------------------------------------------------------------------
do
	local world = startServer({})
	local alice = join(world, 1)
	local bob = join(world, 2)
	local model = glowModels(world)[1]

	cutGlow(world, alice, model)
	check(count(data(world, alice).characters) == 1, "1人目が切れる")
	check(count(data(world, bob).characters) == 0, "1人目が切っても2人目には入らない")
	cutGlow(world, bob, model)
	check(count(data(world, bob).characters) == 1, "同じ竹を2人目も切れる")
	check(model.Parent ~= nil and model.Glow.Transparency == 0, "サーバー上では竹は立ったまま（消すのは各自の画面だけ）")

	-- 1人が切り終えていないあいだは、早く生え直さない
	local id = model:GetAttribute("BambooId")
	world.advance(world.Config.Glow.RegrowAfterAllCutSeconds + 3)
	local stillThere = false
	for _, m in glowModels(world) do
		if m:GetAttribute("BambooId") == id then
			stillThere = true
		end
	end
	check(not stillThere, "2人とも切った竹は早めに生え直す")

	local untouched = glowModels(world)[1]
	local untouchedId = untouched:GetAttribute("BambooId")
	cutGlow(world, alice, untouched)
	world.advance(world.Config.Glow.RegrowAfterAllCutSeconds + 3)
	stillThere = false
	for _, m in glowModels(world) do
		if m:GetAttribute("BambooId") == untouchedId then
			stillThere = true
		end
	end
	check(stillThere, "まだ切っていない人がいる竹は、寿命まで残る")

	-- alice の画面を今から立ち上げる：切った竹は最初から切り株
	local gui = startClient(world, alice)
	check(gui ~= nil, "途中から画面を立ち上げられる")
	check(untouched.Glow.Transparency == 1, "すでに切った竹は、画面を開いた時点で切り株になっている")
	checkClean(world, "2人プレイ")
end

---------------------------------------------------------------------
-- 9. 保存データの修復
---------------------------------------------------------------------
do
	local world = startServer({
		storeData = {
			player_7 = {
				version = 1,
				bamboo = -50,
				characters = {
					c001 = { level = 999, exp = "abc", shards = -3 },
					c006 = { level = 4.7, exp = 12, shards = 2 },
					bad = "not a table",
					c_removed = { level = 5, exp = 1, shards = 0 },
				},
				equipped = "zzz",
				stats = "broken",
			},
			player_8 = "garbage",
		},
	})
	local player = join(world, 7)
	local save = data(world, player)
	checkClean(world, "壊れたデータの読み込み")
	check(save.bamboo == 0, "負の竹材は0に直す")
	check(save.characters.c001.level == world.Config.MaxLevel and save.characters.c001.exp == 0 and save.characters.c001.shards == 0, "範囲外のレベルや壊れた値は直す")
	check(save.characters.c006.level == 4 and save.characters.c006.exp == 12 and save.characters.c006.shards == 2, "正しい値はそのまま（小数は切り捨て）")
	check(save.characters.bad == nil, "壊れたキャラの記録は捨てる")
	check(save.characters.c_removed ~= nil, "定義から消えたキャラの記録は残す（あとで戻せるように）")
	check(save.equipped == nil, "存在しないキャラを連れていたら外す")
	check(save.stats.glowingCut == 0 and save.stats.normalCut == 0, "壊れた統計は0に直す")

	local other = join(world, 8)
	check(data(world, other) ~= nil and data(world, other).bamboo == 0, "形が違うデータは新規として扱う")

	-- 定義にないキャラがあっても画面は作れる
	local gui = startClient(world, player)
	check(gui ~= nil and gui.Hint.Visible == false, "定義にないキャラが混ざっていても画面は動く")
	checkClean(world, "修復後の画面")
end

---------------------------------------------------------------------
-- 10. 保存が使えないとき
---------------------------------------------------------------------
do
	-- Studio のテスト：保存なしで遊べる
	local world = startServer({ isStudio = true, dataStoreUnavailable = true })
	local player = join(world, 11)
	local profile = world.DataService.get(player)
	check(profile ~= nil and profile.saveEnabled == false, "Studio で保存が使えなければ、保存なしで始まる")
	check(world.kicked[player] == nil, "Studio では退出させない")
	local gui = startClient(world, player)
	check(gui.SaveOff.Visible == true, "保存されないことを画面に出す")
	world.removePlayer(player)
	world.advance(1)
	check(world.store.setCalls == 0, "保存なしのときは書き込まない")
	checkClean(world, "Studio・保存なし")
end

do
	-- 本番：読み込みに失敗したら、上書きを避けるため退出させる
	local world = startServer({ isStudio = false, failGet = true, storeData = { player_12 = { bamboo = 99 } } })
	local player = world.addPlayer(12, "Player12")
	world.advance(30)
	check(world.kicked[player] ~= nil, "本番で読み込みに失敗したら退出させる")
	check(world.DataService.get(player) == nil, "失敗したときはデータを作らない")
	check(world.store.getCalls == 3, "読み込みは3回まで試す")
	world.removePlayer(player)
	world.advance(5)
	check(world.store.setCalls == 0 and world.store.data.player_12.bamboo == 99, "失敗したときに元のデータを上書きしない")
	checkClean(world, "本番・読み込み失敗")
end

print(`smoke: {passed} checks passed`)
