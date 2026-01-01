import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Wrench } from "lucide-react";

interface RepairRecord {
  id: number;
  date: string;
  category: string;
  description: string;
  cost: number;
}

interface VehicleRepairReceptionProps {
  vehicleId: number;
  vehicleName: string;
  repairRecords: RepairRecord[];
  onAddRepair: (repair: Omit<RepairRecord, "id">) => void;
}

const repairCategories = [
  "エンジン修理",
  "タイヤ交換",
  "ブレーキ修理",
  "バッテリー交換",
  "オイル交換",
  "車検整備",
  "板金塗装",
  "電装系修理",
  "その他",
];

export default function VehicleRepairReception({
  vehicleId,
  vehicleName,
  repairRecords,
  onAddRepair,
}: VehicleRepairReceptionProps) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newRepair, setNewRepair] = useState({
    date: new Date().toISOString().split("T")[0],
    category: "",
    description: "",
    cost: "",
  });

  const handleAddRepair = () => {
    if (!newRepair.category || !newRepair.cost) {
      alert("修理科目と修理費用は必須です");
      return;
    }

    onAddRepair({
      date: newRepair.date,
      category: newRepair.category,
      description: newRepair.description,
      cost: parseInt(newRepair.cost),
    });

    setNewRepair({
      date: new Date().toISOString().split("T")[0],
      category: "",
      description: "",
      cost: "",
    });
    setShowAddDialog(false);
    alert("修理情報が追加されました");
  };

  const totalRepairCost = repairRecords.reduce((sum, record) => sum + record.cost, 0);
  const repairCount = repairRecords.length;

  return (
    <Card className="bg-gradient-to-br from-orange-50 to-white border-2 border-orange-300 shadow-lg">
      <CardHeader className="bg-gradient-to-r from-orange-100 to-orange-50 border-b-2 border-orange-200">
        <div className="flex justify-between items-center">
          <CardTitle className="text-base font-bold text-orange-900">
            <Wrench className="inline h-5 w-5 mr-2" />
            修理履歴 - {vehicleName}
          </CardTitle>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-orange-600 hover:bg-orange-700 text-white">
                <Plus className="h-4 w-4 mr-1" />
                修理受付
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>修理受付 - {vehicleName}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">修理日</label>
                  <Input
                    type="date"
                    value={newRepair.date}
                    onChange={(e) => setNewRepair({ ...newRepair, date: e.target.value })}
                    className="border-2 border-orange-300"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">修理科目 *</label>
                  <Select value={newRepair.category} onValueChange={(value) => setNewRepair({ ...newRepair, category: value })}>
                    <SelectTrigger className="border-2 border-orange-300">
                      <SelectValue placeholder="選択してください" />
                    </SelectTrigger>
                    <SelectContent>
                      {repairCategories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">修理内容</label>
                  <Input
                    type="text"
                    value={newRepair.description}
                    onChange={(e) => setNewRepair({ ...newRepair, description: e.target.value })}
                    placeholder="例: フロントブレーキパッド交換"
                    className="border-2 border-orange-300"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-1">修理費用 (円) *</label>
                  <Input
                    type="number"
                    value={newRepair.cost}
                    onChange={(e) => setNewRepair({ ...newRepair, cost: e.target.value })}
                    placeholder="例: 15000"
                    className="border-2 border-orange-300"
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleAddRepair} className="flex-1 bg-orange-600 hover:bg-orange-700">
                    追加
                  </Button>
                  <Button onClick={() => setShowAddDialog(false)} variant="outline" className="flex-1">
                    キャンセル
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {/* サマリー */}
        <div className="grid grid-cols-2 gap-4 mb-4 p-3 bg-orange-100 rounded-lg border-2 border-orange-300">
          <div>
            <p className="text-xs text-orange-700 font-medium">修理回数</p>
            <p className="text-2xl font-bold text-orange-900">{repairCount} 回</p>
          </div>
          <div>
            <p className="text-xs text-orange-700 font-medium">修理費用合計</p>
            <p className="text-2xl font-bold text-orange-900">¥{totalRepairCost.toLocaleString()}</p>
          </div>
        </div>

        {/* 修理履歴リスト */}
        {repairRecords.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-4">修理履歴がありません</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {repairRecords.map((record) => (
              <div key={record.id} className="p-3 bg-white rounded-lg border border-orange-200 shadow-sm">
                <div className="flex justify-between items-start mb-1">
                  <p className="text-sm font-semibold text-orange-900">{record.category}</p>
                  <p className="text-sm font-bold text-orange-700">¥{record.cost.toLocaleString()}</p>
                </div>
                <p className="text-xs text-gray-600 mb-1">{record.date}</p>
                {record.description && <p className="text-xs text-gray-700">{record.description}</p>}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
