// Node.js 18+の組み込みfetchを使用

const testStaffAddAPI = async () => {
  const baseUrl = 'http://localhost:3000';
  
  // スタッフ情報
  const staffData = {
    staffId: 'TEST001',
    phoneNumber: '09011112222',
    address: '愛知県名古屋市中区',
    bankName: '大垣共立銀行',
    bankBranch: '本店',
    accountNumber: '1234567',
    accountHolder: 'テストスタッフ',
    accountType: 'ordinary',
    joinDate: '2026-01-01',
    dispatchCompany: 'テスト運送',
    priceParcel: 150,
    pricePost: 100,
    priceSize160: 200,
    priceSize170: 0,
    priceSize180: 0,
    priceSize200: 0,
    priceCashOnDelivery: 0,
    monthlyLeaseAmount: 30000,
    royaltyRate: 5000,
    assignedVehicleId: null,
    status: 'active'
  };
  
  console.log('スタッフ登録APIテスト開始...');
  console.log('送信データ:', JSON.stringify(staffData, null, 2));
  
  try {
    const response = await fetch(`${baseUrl}/api/trpc/staff.add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ input: staffData })
    });
    
    const result = await response.json();
    console.log('レスポンスステータス:', response.status);
    console.log('レスポンスデータ:', JSON.stringify(result, null, 2));
    
    if (response.ok) {
      console.log('✅ スタッフ登録成功！');
    } else {
      console.log('❌ スタッフ登録失敗');
    }
  } catch (error) {
    console.error('エラー:', error.message);
  }
};

testStaffAddAPI();
