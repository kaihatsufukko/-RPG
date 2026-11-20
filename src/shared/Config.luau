--!strict
-- 調整用の数値。すべて仮の値で、遊びながら変える前提。

local Config = {
	-- 保存
	DataStoreName = "TaketoriProto_v1",
	AutosaveSeconds = 120,

	-- 育成
	MaxLevel = 100,
	ExpPerBamboo = 10, -- 竹材1つで得られる経験値
	MaxFeedPerRequest = 100,
	CompanionExpPerTick = 5, -- 連れ歩きで得られる経験値
	CompanionTickSeconds = 10,

	-- 竹林の広さと竹の数
	Grove = {
		Seed = 20261120,
		Radius = 120,
		ClearingRadius = 18, -- スポーン地点まわりの空き地
		MinSpacing = 6,
		NormalCount = 260,
		GlowSlotCount = 24, -- 光る竹が生える候補地の数
		HalfSize = 170, -- 見えない壁までの距離
	},

	-- 光る竹
	Glow = {
		ActiveCount = 8, -- 同時に生えている数
		LifetimeSeconds = 180,
		RegrowAfterAllCutSeconds = 25, -- その場の全員が切り終えたあと、生え直すまで
		PromptDistance = 10,
	},

	-- 普通の竹
	Normal = {
		RegrowSeconds = 40,
		HoldSeconds = 0.6,
		YieldMin = 1,
		YieldMax = 2,
		PromptDistance = 7,
	},

	-- クライアントからの要求の最短間隔
	RequestCooldownSeconds = 0.15,
}

return Config
