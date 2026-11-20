--!strict
-- 計算だけのモジュール（抽選、レベル、定義データ）のテスト。
-- 実行： lune run tests/logic

local Areas = require("../src/shared/Areas")
local Characters = require("../src/shared/Characters")
local Config = require("../src/shared/Config")
local Leveling = require("../src/shared/Leveling")
local Rarities = require("../src/shared/Rarities")
local Roll = require("../src/shared/Roll")

local passed = 0

local function check(condition: boolean, message: string)
	if not condition then
		error("FAIL: " .. message, 2)
	end
	passed += 1
end

local function near(a: number, b: number, tolerance: number): boolean
	return math.abs(a - b) <= tolerance
end

-- 抽選 -------------------------------------------------------------
check(Roll.weightedIndex({ 60, 25, 10 }, 0) == 1, "r=0 は最初の項目")
check(Roll.weightedIndex({ 60, 25, 10 }, 0.6315) == 1, "境目の手前は1番目")
check(Roll.weightedIndex({ 60, 25, 10 }, 0.6316) == 2, "境目を越えたら2番目")
check(Roll.weightedIndex({ 60, 25, 10 }, 0.8947) == 2, "2つめの境目の手前は2番目")
check(Roll.weightedIndex({ 60, 25, 10 }, 0.8948) == 3, "2つめの境目を越えたら3番目")
check(Roll.weightedIndex({ 60, 25, 10 }, 0.999999) == 3, "r がほぼ1なら最後の項目")
check(Roll.weightedIndex({ 0, 5 }, 0) == 2, "重み0の項目は選ばれない")
check(not pcall(Roll.weightedIndex, {}, 0.5), "空の重みはエラー")

do
	local counts = { 0, 0, 0 }
	local n = 200000
	for _ = 1, n do
		local index = Roll.weightedIndex({ 60, 25, 10 }, math.random())
		counts[index] += 1
	end
	check(near(counts[1] / n, 60 / 95, 0.01), "白の割合")
	check(near(counts[2] / n, 25 / 95, 0.01), "青の割合")
	check(near(counts[3] / n, 10 / 95, 0.01), "緑の割合")
end

do
	local percentages = Roll.percentages({ 60, 25, 10 })
	check(near(percentages[1] + percentages[2] + percentages[3], 100, 1e-9), "百分率の合計は100")
	check(near(percentages[1], 63.157, 0.01), "白は約63%")
end

-- レベル -----------------------------------------------------------
check(Leveling.expToNext(1) == 30, "Lv1→2 は 30")
check(Leveling.expToNext(2) == 45, "Lv2→3 は 45")

do
	local level, exp, gained = Leveling.addExp(1, 0, 29, 100)
	check(level == 1 and exp == 29 and gained == 0, "足りなければ上がらない")

	level, exp, gained = Leveling.addExp(1, 29, 1, 100)
	check(level == 2 and exp == 0 and gained == 1, "ちょうどで1上がる")

	level, exp, gained = Leveling.addExp(1, 0, 30 + 45 + 10, 100)
	check(level == 3 and exp == 10 and gained == 2, "まとめて2上がり、余りが残る")

	level, exp, gained = Leveling.addExp(99, 0, 1e9, 100)
	check(level == 100 and exp == 0 and gained == 1, "上限で止まり、余りは捨てる")

	level, exp, gained = Leveling.addExp(100, 0, 500, 100)
	check(level == 100 and exp == 0 and gained == 0, "上限では増えない")
end

do
	local total = Leveling.expToMax(1, 0, 100)
	check(total == 75735, "Lv1 から上限までの合計")
	local level, exp = Leveling.addExp(1, 0, total, 100)
	check(level == 100 and exp == 0, "合計ぴったりで上限に届く")
	local almost = Leveling.addExp(1, 0, total - 1, 100)
	check(almost == 99, "1足りなければ届かない")
	check(Leveling.expToMax(100, 0, 100) == 0, "上限なら残りは0")
	check(Leveling.expToMax(1, 20, 100) == total - 20, "持っている経験値は差し引く")
end

check(Leveling.power(10, 2, 1) == 10, "Lv1 のつよさ")
check(Leveling.power(10, 2, 100) == 208, "Lv100 のつよさ")

-- 定義データ -------------------------------------------------------
do
	local seen: { [string]: boolean } = {}
	for _, def in Characters.list do
		check(not seen[def.id], "id の重複: " .. def.id)
		seen[def.id] = true
		check(Characters.byId[def.id] == def, "byId で引ける: " .. def.id)
		check(Rarities.get(def.rarity) ~= nil, "レア度が定義されている: " .. def.id)
		check(Areas.get(def.area) ~= nil, "エリアが定義されている: " .. def.id)
		check(#def.bodyColor == 3 and #def.accentColor == 3, "色は3要素: " .. def.id)
		check(#def.name > 0 and #def.description > 0, "名前と説明がある: " .. def.id)
	end
	check(#Characters.list == 10, "試作のキャラは10体")
end

for index, rarity in Rarities.list do
	check(rarity.id == index, "レア度の id は並び順と同じ")
	check(#rarity.color == 3 and rarity.holdSeconds > 0, "レア度の色と長押し秒数")
end
check(#Rarities.list == 5, "レア度は5段階")

for _, area in Areas.list do
	check(#area.glowWeights > 0, "光る竹の設定がある")
	for _, entry in area.glowWeights do
		check(entry.weight > 0, "重みは正の数")
		check(Rarities.get(entry.rarity) ~= nil, "出る竹のレア度が定義されている")
		check(#Characters.pool(area.id, entry.rarity) > 0, `エリア{area.id}・レア度{entry.rarity}に出るキャラがいる`)
	end
	check(#Characters.pool(area.id, area.starterRarity) > 0, "最初の竹から出るキャラがいる")
end

-- 設定 -------------------------------------------------------------
check(Config.Glow.ActiveCount <= Config.Grove.GlowSlotCount - 1, "光る竹の同時数は候補地より少ない")
check(Config.Normal.YieldMin <= Config.Normal.YieldMax, "竹材の最小と最大")
check(Config.Grove.ClearingRadius < Config.Grove.Radius, "空き地は竹林より小さい")

print(`logic: {passed} checks passed`)
