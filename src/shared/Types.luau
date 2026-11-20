--!strict
-- サーバーとクライアントで共有する型。

export type CharacterState = {
	level: number,
	exp: number,
	shards: number, -- 絆のかけら（同じキャラが重なった回数）
}

export type Stats = {
	glowingCut: number,
	normalCut: number,
}

-- 保存されるデータ
export type PlayerData = {
	version: number,
	bamboo: number, -- 竹材
	characters: { [string]: CharacterState },
	equipped: string?, -- 連れているキャラの id
	stats: Stats,
}

-- クライアントに送る状態
export type Snapshot = {
	bamboo: number,
	characters: { [string]: CharacterState },
	equipped: string?,
	stats: Stats,
	saveEnabled: boolean,
}

export type ObtainedInfo = {
	id: string,
	isNew: boolean,
	shards: number,
}

export type InitialState = {
	state: Snapshot,
	cutIds: { number }, -- すでに切った光る竹の id
}

return {}
