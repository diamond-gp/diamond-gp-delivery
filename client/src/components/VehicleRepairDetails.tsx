import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";

interface RepairDetail {
  id: number;
  repairDate: string;
  repairCategory: string;
  repairCost: number;
  description: string;
}

interface VehicleRepairDetailsProps {
  vehicleId: number;
  vehicleName: string;
}

export function VehicleRepairDetails({ vehicleId, vehicleName }: VehicleRepairDetailsProps) {
  const [repairDetails, setRepairDetails] = useState<RepairDetail[]>([
    { id: 1, repairDate: "2025-12-15", repairCategory: "オイル交換", repairCost: 5000, description: "定期メンテナンス" },
    { id: 2, repairDate: "2025-11-20", repairCategory: "タイヤ交換", repairCost: 15000, description: "冬タイヤへ交換" },
  ]);
  const [newRepair, setNewRepair] = useState({
    repairDate: "",
    repairCategory: "",
    repairCost: 0,
    description: "",
  });
  const [isAddingRepair, setIsAddingRepair] = useState(false);

  const handleAddRepair = () => {
    if (!newRepair.repairDate || !newRepair.repairCategory || newRepair.repairCost <= 0) {
      alert("修理日、修理科目、修理費用は必須です");
      return;
    }

    const repair: RepairDetail = {
      id: Date.now(),
      ...newRepair,
    };

    setRepairDetails([...repairDetails, repair]);
    setNewRepair({ repairDate: "", repairCategory: "", repairCost: 0, description: "" });
    setIsAddingRepair(false);
  };

  const handleDeleteRepair = (id: number) => {
    setRepairDetails(repairDetails.filter((r) => r.id !== id));
  };

  const totalRepairCost = repairDetails.reduce((sum, r) => sum + r.repairCost, 0);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700">
          修理詳細
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-gradient-to-br from-blue-50 to-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-blue-800">{vehicleName} - 修理詳細</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* 修理費用合計 */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-lg shadow-lg">
            <p className="text-lg font-semibold">修理費用合計: ¥{totalRepairCost.toLocaleString()}</p>
            <p className="text-sm text-blue-100">修理回数: {repairDetails.length}回</p>
          </div>

          {/* 修理履歴一覧 */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-800">修理履歴</h3>
              <Button
                onClick={() => setIsAddingRepair(true)}
                size="sm"
                className="bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700"
              >
                <Plus size={16} className="mr-1" />
                修理追加
              </Button>
            </div>

            {repairDetails.length === 0 && (
              <p className="text-gray-500 text-center py-4">修理履歴がありません</p>
            )}

            {repairDetails.map((repair) => (
              <div
                key={repair.id}
                className="bg-white border-2 border-blue-200 rounded-lg p-4 shadow-md hover:shadow-lg transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-gray-500">修理日</p>
                      <p className="font-semibold text-gray-800">{repair.repairDate}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">修理科目</p>
                      <p className="font-semibold text-gray-800">{repair.repairCategory}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">修理費用</p>
                      <p className="font-semibold text-blue-600">¥{repair.repairCost.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">詳細説明</p>
                      <p className="text-sm text-gray-700">{repair.description || "なし"}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteRepair(repair.id)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 size={18} />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* 新規修理追加フォーム */}
          {isAddingRepair && (
            <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-blue-800">新規修理追加</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">修理日 *</label>
                  <Input
                    type="date"
                    value={newRepair.repairDate}
                    onChange={(e) => setNewRepair({ ...newRepair, repairDate: e.target.value })}
                    className="border-blue-300 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">修理科目 *</label>
                  <Input
                    type="text"
                    placeholder="例: オイル交換"
                    value={newRepair.repairCategory}
                    onChange={(e) => setNewRepair({ ...newRepair, repairCategory: e.target.value })}
                    className="border-blue-300 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">修理費用 * (円)</label>
                  <Input
                    type="number"
                    placeholder="例: 5000"
                    value={newRepair.repairCost || ""}
                    onChange={(e) => setNewRepair({ ...newRepair, repairCost: Number(e.target.value) })}
                    className="border-blue-300 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">詳細説明</label>
                  <Input
                    type="text"
                    placeholder="例: 定期メンテナンス"
                    value={newRepair.description}
                    onChange={(e) => setNewRepair({ ...newRepair, description: e.target.value })}
                    className="border-blue-300 focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddingRepair(false);
                    setNewRepair({ repairDate: "", repairCategory: "", repairCost: 0, description: "" });
                  }}
                  className="border-gray-300"
                >
                  キャンセル
                </Button>
                <Button
                  onClick={handleAddRepair}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700"
                >
                  追加
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
