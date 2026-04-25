import { useEffect, useState } from "react";
import { PageShell } from "@/components/ui/page-shell";
import { InfoCard } from "@/components/ui/info-card";
import { indexedDbAdapter, STORE_NAMES } from "@/db/adapter/indexeddb-adapter";
import type { StoreName } from "@/db/adapter/indexeddb-adapter";

interface StoreData {
  name: string;
  count: number;
  data: any[];
}

export function DatabaseViewerPage() {
  const [stores, setStores] = useState<StoreData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStore, setSelectedStore] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        await indexedDbAdapter.init();
        
        const storeDataList: StoreData[] = [];
        
        for (const storeName of Object.values(STORE_NAMES)) {
          try {
            const allData = await indexedDbAdapter.getAll(storeName as StoreName);
            storeDataList.push({
              name: storeName,
              count: allData.length,
              data: allData,
            });
          } catch (error) {
            console.error(`Failed to load ${storeName}:`, error);
            storeDataList.push({
              name: storeName,
              count: 0,
              data: [],
            });
          }
        }
        
        setStores(storeDataList);
      } catch (error) {
        console.error("Failed to load database:", error);
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, []);

  const handleClearStore = async (storeName: string) => {
    if (!confirm(`确定要清空 ${storeName} 吗？此操作不可恢复！`)) {
      return;
    }
    
    try {
      const transaction = await indexedDbAdapter.transaction(async () => {
        const db = await (indexedDbAdapter as any).getDb();
        const tx = db.transaction(storeName, "readwrite");
        await tx.objectStore(storeName).clear();
        return new Promise((resolve, reject) => {
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        });
      });
      
      // 重新加载数据
      const updatedStores = stores.map(store => 
        store.name === storeName 
          ? { ...store, count: 0, data: [] }
          : store
      );
      setStores(updatedStores);
      alert(`已清空 ${storeName}`);
    } catch (error) {
      alert(`清空失败: ${error}`);
    }
  };

  const handleExportData = () => {
    const exportData = stores.reduce((acc, store) => {
      acc[store.name] = store.data;
      return acc;
    }, {} as Record<string, any[]>);
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `family-cfo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <PageShell title="数据库查看器" subtitle="正在加载数据...">
        <InfoCard title="加载中">
          <p>请稍候...</p>
        </InfoCard>
      </PageShell>
    );
  }

  const selectedStoreData = selectedStore 
    ? stores.find(s => s.name === selectedStore)
    : null;

  return (
    <PageShell 
      title="数据库查看器" 
      subtitle={`共 ${stores.length} 个数据表`}
      action={
        <button className="action-link" onClick={handleExportData}>
          导出JSON
        </button>
      }
    >
      {/* 概览卡片 */}
      <div className="card-grid">
        {stores.map(store => (
          <InfoCard 
            key={store.name} 
            title={store.name}
            action={
              <div style={{ display: "flex", gap: "8px" }}>
                <button 
                  className="action-link"
                  onClick={() => setSelectedStore(store.name)}
                  style={{ fontSize: "12px" }}
                >
                  查看
                </button>
                <button 
                  className="action-link"
                  onClick={() => handleClearStore(store.name)}
                  style={{ fontSize: "12px", color: "#dc2626" }}
                >
                  清空
                </button>
              </div>
            }
          >
            <p style={{ margin: 0, fontSize: "24px", fontWeight: "bold", color: "#059669" }}>
              {store.count}
            </p>
            <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "#6b7280" }}>
              条记录
            </p>
          </InfoCard>
        ))}
      </div>

      {/* 详细数据表格 */}
      {selectedStoreData && (
        <InfoCard 
          title={`${selectedStoreData.name} - 详细数据 (${selectedStoreData.count}条)`}
          action={
            <button 
              className="action-link"
              onClick={() => setSelectedStore(null)}
            >
              关闭
            </button>
          }
        >
          {selectedStoreData.count === 0 ? (
            <p style={{ textAlign: "center", color: "#6b7280" }}>暂无数据</p>
          ) : (
            <div style={{ overflowX: "auto", maxHeight: "600px", overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#f3f4f6", position: "sticky", top: 0 }}>
                    {Object.keys(selectedStoreData.data[0] || {}).map(key => (
                      <th 
                        key={key} 
                        style={{ 
                          padding: "8px", 
                          textAlign: "left", 
                          borderBottom: "2px solid #e5e7eb",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selectedStoreData.data.map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: "1px solid #e5e7eb" }}>
                      {Object.values(row).map((value: any, vIdx) => (
                        <td key={vIdx} style={{ padding: "8px", maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {typeof value === "object" 
                            ? JSON.stringify(value) 
                            : String(value)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </InfoCard>
      )}
    </PageShell>
  );
}
