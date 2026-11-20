--!strict
-- レア度の定義。色は 0〜255 の RGB。

export type Rarity = {
	id: number,
	name: string,
	stars: string,
	color: { number },
	holdSeconds: number, -- 切るのにかかる長押しの秒数
	rainbow: boolean,
}

local list: { Rarity } = {
	{ id = 1, name = "白", stars = "★", color = { 245, 245, 235 }, holdSeconds = 1.2, rainbow = false },
	{ id = 2, name = "青", stars = "★★", color = { 70, 150, 255 }, holdSeconds = 1.8, rainbow = false },
	{ id = 3, name = "緑", stars = "★★★", color = { 60, 255, 140 }, holdSeconds = 2.6, rainbow = false },
	{ id = 4, name = "赤", stars = "★★★★", color = { 255, 70, 70 }, holdSeconds = 3.4, rainbow = false },
	{ id = 5, name = "虹", stars = "★★★★★", color = { 255, 255, 255 }, holdSeconds = 4.2, rainbow = true },
}

local Rarities = {
	list = list,
}

function Rarities.get(id: number): Rarity?
	return list[id]
end

return Rarities
