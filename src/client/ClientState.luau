--!strict
-- サーバーから届いた自分の状態を持っておき、変わったら画面に知らせる。

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Types = require(Shared.Types)

type Snapshot = Types.Snapshot
type Listener = (Snapshot) -> ()

local ClientState = {}

local current: Snapshot = {
	bamboo = 0,
	characters = {},
	equipped = nil,
	stats = { glowingCut = 0, normalCut = 0 },
	saveEnabled = true,
}
local listeners: { Listener } = {}

function ClientState.get(): Snapshot
	return current
end

function ClientState.set(snapshot: Snapshot)
	current = snapshot
	for _, listener in listeners do
		task.spawn(listener, snapshot)
	end
end

-- 登録した時点の状態でも1回呼ぶ
function ClientState.observe(listener: Listener)
	table.insert(listeners, listener)
	task.spawn(listener, current)
end

return ClientState
