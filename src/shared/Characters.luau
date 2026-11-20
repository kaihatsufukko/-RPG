--!strict
-- キャラの定義（仮）。
-- id は保存データの鍵なので変えない。名前、色、説明、能力はいつでも差し替えてよい。

export type Ears = "none" | "round" | "long" | "pointy"

export type CharacterDef = {
	id: string,
	name: string,
	rarity: number,
	area: number,
	bodyColor: { number },
	accentColor: { number },
	ears: Ears,
	basePower: number,
	powerPerLevel: number,
	description: string,
}

local list: { CharacterDef } = {
	{
		id = "c001",
		name = "こたけ",
		rarity = 1,
		area = 1,
		bodyColor = { 150, 200, 110 },
		accentColor = { 240, 230, 180 },
		ears = "none",
		basePower = 10,
		powerPerLevel = 2,
		description = "竹の子から生まれた小さな精。",
	},
	{
		id = "c002",
		name = "すずめ丸",
		rarity = 1,
		area = 1,
		bodyColor = { 170, 120, 80 },
		accentColor = { 240, 220, 190 },
		ears = "none",
		basePower = 9,
		powerPerLevel = 2,
		description = "竹林をとびまわる、まるいすずめ。",
	},
	{
		id = "c003",
		name = "のうさぎ",
		rarity = 1,
		area = 1,
		bodyColor = { 225, 215, 200 },
		accentColor = { 255, 190, 190 },
		ears = "long",
		basePower = 10,
		powerPerLevel = 2,
		description = "足のはやい、こわがりなうさぎ。",
	},
	{
		id = "c004",
		name = "たぬ吉",
		rarity = 1,
		area = 1,
		bodyColor = { 130, 100, 80 },
		accentColor = { 60, 45, 40 },
		ears = "round",
		basePower = 11,
		powerPerLevel = 2,
		description = "食いしんぼうの子だぬき。",
	},
	{
		id = "c005",
		name = "かわず",
		rarity = 1,
		area = 1,
		bodyColor = { 110, 190, 120 },
		accentColor = { 230, 240, 200 },
		ears = "round",
		basePower = 9,
		powerPerLevel = 2,
		description = "雨の日によく鳴くかえる。",
	},
	{
		id = "c006",
		name = "きつね火",
		rarity = 2,
		area = 1,
		bodyColor = { 250, 170, 70 },
		accentColor = { 255, 250, 240 },
		ears = "pointy",
		basePower = 16,
		powerPerLevel = 3,
		description = "しっぽに小さな火をともす子ぎつね。",
	},
	{
		id = "c007",
		name = "つばめ",
		rarity = 2,
		area = 1,
		bodyColor = { 50, 60, 110 },
		accentColor = { 230, 80, 70 },
		ears = "none",
		basePower = 15,
		powerPerLevel = 3,
		description = "遠い国から宝をはこぶつばめ。",
	},
	{
		id = "c008",
		name = "ささ熊",
		rarity = 2,
		area = 1,
		bodyColor = { 245, 245, 245 },
		accentColor = { 40, 40, 40 },
		ears = "round",
		basePower = 17,
		powerPerLevel = 3,
		description = "笹の葉が大好きな、のんびり屋。",
	},
	{
		id = "c009",
		name = "月うさぎ",
		rarity = 3,
		area = 1,
		bodyColor = { 255, 245, 200 },
		accentColor = { 255, 215, 120 },
		ears = "long",
		basePower = 26,
		powerPerLevel = 4,
		description = "月からおりてきた、光るうさぎ。",
	},
	{
		id = "c010",
		name = "ちび竜",
		rarity = 3,
		area = 1,
		bodyColor = { 90, 200, 190 },
		accentColor = { 255, 230, 120 },
		ears = "pointy",
		basePower = 28,
		powerPerLevel = 4,
		description = "首に小さな珠をさげた竜の子。",
	},
}

local byId: { [string]: CharacterDef } = {}
for _, def in list do
	byId[def.id] = def
end

local Characters = {
	list = list,
	byId = byId,
}

-- そのエリアで、そのレア度の竹から生まれるキャラの一覧
function Characters.pool(area: number, rarity: number): { CharacterDef }
	local pool = {}
	for _, def in list do
		if def.area == area and def.rarity == rarity then
			table.insert(pool, def)
		end
	end
	return pool
end

return Characters
