--!strict
-- エリアの定義。試作はエリア1（里の竹林）だけ。

export type GlowWeight = { rarity: number, weight: number }

export type AreaDef = {
	id: number,
	name: string,
	glowWeights: { GlowWeight }, -- 光る竹のレア度ごとの出やすさ
	starterRarity: number, -- スポーン地点のそばに必ず生える竹のレア度
}

local list: { AreaDef } = {
	{
		id = 1,
		name = "里の竹林",
		glowWeights = {
			{ rarity = 1, weight = 60 },
			{ rarity = 2, weight = 25 },
			{ rarity = 3, weight = 10 },
		},
		starterRarity = 1,
	},
}

local Areas = {
	list = list,
}

function Areas.get(id: number): AreaDef?
	return list[id]
end

return Areas
