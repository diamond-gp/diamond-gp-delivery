import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Edit2, Trash2, Save, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AreaMaster {
  id: number;
  areaName: string;
  prefecture: string;
  displayOrder: number;
  isActive: boolean;
}

export function AreaMasterManagement() {
  const [areaMasters, setAreaMasters] = useState<AreaMaster[]>([
    { id: 1, areaName: "中川区", prefecture: "愛知県", displayOrder: 1, isActive: true },
    { id: 2, areaName: "中村区", prefecture: "愛知県", displayOrder: 2, isActive: true },
    { id: 3, areaName: "一宮", prefecture: "愛知県", displayOrder: 3, isActive: true },
    { id: 4, areaName: "岐阜市", prefecture: "岐阜県", displayOrder: 4, isActive: true },
  ]);
  const [editingArea, setEditingArea] = useState<number | null>(null);
  const [isAddingArea, setIsAddingArea] = useState(false);
  const [newArea, setNewArea] = useState({
    areaName: "",
    prefecture: "愛知県",
    displayOrder: areaMasters.length + 1,
  });

  const handleAddArea = () => {
    if (!newArea.areaName) {
      alert("エリア名は必須です");
      return;
    }

    const area: AreaMaster = {
      id: Date.now(),
      ...newArea,
      isActive: true,
    };

    setAreaMasters([...areaMasters, area]);
    setNewArea({ areaName: "", prefecture: "愛知県", displayOrder: areaMasters.length + 2 });
    setIsAddingArea(false);
  };

  const handleDeleteArea = (id: number) => {
    if (confirm("このエリアを削除してもよろしいですか？")) {
      setAreaMasters(areaMasters.filter((a) => a.id !== id));
    }
  };

  const handleToggleActive = (id: number) => {
    setAreaMasters(
      areaMasters.map((a) => (a.id === id ? { ...a, isActive: !a.isActive } : a))
    );
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="bg-gradient-to-r from-purple-500 to-purple-600 text-white hover:from-purple-600 hover:to-purple-700">
          担当エリアマスター管理
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto bg-gradient-to-br from-purple-50 to-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-purple-800">担当エリアマスター管理</DialogTitle>
          <p className="text-sm text-gray-600">スタッフの担当エリアを一元管理します</p>
        </DialogHeader>

        <div className="space-y-4">
          {/* エリア追加ボタン */}
          <div className="flex justify-end">
            <Button
              onClick={() => setIsAddingArea(true)}
              size="sm"
              className="bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700"
            >
              <Plus size={16} className="mr-1" />
              エリア追加
            </Button>
          </div>

          {/* 新規エリア追加フォーム */}
          {isAddingArea && (
            <div className="bg-purple-50 border-2 border-purple-300 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-purple-800">新規エリア追加</h4>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">エリア名 *</label>
                  <Input
                    type="text"
                    placeholder="例: 中川区"
                    value={newArea.areaName}
                    onChange={(e) => setNewArea({ ...newArea, areaName: e.target.value })}
                    className="border-purple-300 focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">都道府県 *</label>
                  <Select
                    value={newArea.prefecture}
                    onValueChange={(value) => setNewArea({ ...newArea, prefecture: value })}
                  >
                    <SelectTrigger className="border-purple-300 focus:border-purple-500">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="愛知県">愛知県</SelectItem>
                      <SelectItem value="岐阜県">岐阜県</SelectItem>
                      <SelectItem value="三重県">三重県</SelectItem>
                      <SelectItem value="静岡県">静岡県</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">表示順</label>
                  <Input
                    type="number"
                    value={newArea.displayOrder}
                    onChange={(e) => setNewArea({ ...newArea, displayOrder: Number(e.target.value) })}
                    className="border-purple-300 focus:border-purple-500"
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddingArea(false);
                    setNewArea({ areaName: "", prefecture: "愛知県", displayOrder: areaMasters.length + 1 });
                  }}
                  className="border-gray-300"
                >
                  キャンセル
                </Button>
                <Button
                  onClick={handleAddArea}
                  className="bg-gradient-to-r from-purple-500 to-purple-600 text-white hover:from-purple-600 hover:to-purple-700"
                >
                  追加
                </Button>
              </div>
            </div>
          )}

          {/* エリア一覧 */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-gray-800">登録済みエリア</h3>
            {areaMasters.length === 0 && (
              <p className="text-gray-500 text-center py-4">登録済みエリアがありません</p>
            )}

            {areaMasters
              .sort((a, b) => a.displayOrder - b.displayOrder)
              .map((area) => (
                <div
                  key={area.id}
                  className={`bg-white border-2 rounded-lg p-3 shadow-md hover:shadow-lg transition-shadow ${
                    area.isActive ? "border-purple-200" : "border-gray-300 opacity-60"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex-1 grid grid-cols-4 gap-3">
                      <div>
                        <p className="text-xs text-gray-500">エリア名</p>
                        <p className="font-semibold text-gray-800">{area.areaName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">都道府県</p>
                        <p className="text-sm text-gray-700">{area.prefecture}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">表示順</p>
                        <p className="text-sm text-gray-700">{area.displayOrder}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">状態</p>
                        <span
                          className={`inline-block px-2 py-1 text-xs rounded-full ${
                            area.isActive
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {area.isActive ? "有効" : "無効"}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleActive(area.id)}
                        className="text-blue-500 hover:text-blue-700 hover:bg-blue-50"
                      >
                        {area.isActive ? "無効化" : "有効化"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteArea(area.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 size={18} />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
