import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Crown, Users, Gamepad2, TrendingUp, Settings, Wallet, History, UserPlus, BarChart3, DollarSign, Activity, Shield, LogOut } from "lucide-react";

export default function AdminDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [gameSettings, setGameSettings] = useState({
    rtpPercentage: "95.00",
    algorithm: "STATIC",
    jackpotRate: "1.00"
  });

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'admin')) {
      toast({
        title: "غير مصرح",
        description: "يتم تسجيل الدخول مرة أخرى...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [user, isLoading, toast]);

  const { data: walletTotals } = useQuery<{
    adminTotal: string;
    agentTotal: string;
    playerTotal: string;
    profitTotal: string;
  }>({
    queryKey: ["/api/wallet-totals"],
    retry: false,
  });

  const { data: transactions } = useQuery<any[]>({
    queryKey: ["/api/transactions"],
    retry: false,
  });

  const { data: currentGameSettings } = useQuery<{
    rtpPercentage: string;
    algorithm: string;
    jackpotRate: string;
  }>({
    queryKey: ["/api/game-settings"],
    retry: false,
  });

  useEffect(() => {
    if (currentGameSettings) {
      setGameSettings(currentGameSettings);
    }
  }, [currentGameSettings]);

  const updateGameSettingsMutation = useMutation({
    mutationFn: async (settings: any) => {
      await apiRequest("POST", "/api/game-settings", settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/game-settings"] });
      toast({
        title: "تم الحفظ",
        description: "تم تحديث إعدادات اللعبة بنجاح",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "غير مصرح",
          description: "يتم تسجيل الدخول مرة أخرى...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "خطأ",
        description: "فشل في تحديث الإعدادات",
        variant: "destructive",
      });
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (userData: any) => {
      await apiRequest("POST", "/api/users", userData);
    },
    onSuccess: () => {
      toast({
        title: "تم الإنشاء",
        description: "تم إنشاء المستخدم بنجاح",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "غير مصرح",
          description: "يتم تسجيل الدخول مرة أخرى...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "خطأ",
        description: "فشل في إنشاء المستخدم",
        variant: "destructive",
      });
    },
  });

  const walletOperationMutation = useMutation({
    mutationFn: async (operationData: any) => {
      await apiRequest("POST", "/api/wallet/operation", operationData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wallet-totals"] });
      toast({
        title: "تم التنفيذ",
        description: "تم تنفيذ العملية بنجاح",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "غير مصرح",
          description: "يتم تسجيل الدخول مرة أخرى...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "خطأ",
        description: "فشل في تنفيذ العملية",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  if (isLoading) {
    return <div>جاري التحميل...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Sidebar */}
      <div className="fixed inset-y-0 right-0 w-64 bg-white shadow-lg">
        <div className="p-6 border-b">
          <div className="flex items-center">
            <div className="h-10 w-10 bg-primary rounded-full flex items-center justify-center">
              <Crown className="text-white h-5 w-5" />
            </div>
            <div className="mr-3">
              <h3 className="font-medium text-gray-900">{user?.username || 'المدير العام'}</h3>
              <p className="text-sm text-gray-500">مدير النظام</p>
            </div>
          </div>
        </div>
        
        <nav className="mt-6">
          <a href="#" className="flex items-center px-6 py-3 text-primary bg-blue-50 border-l-4 border-primary">
            <Settings className="ml-3 h-5 w-5" />
            لوحة التحكم
          </a>
          <button onClick={handleLogout} className="flex items-center px-6 py-3 text-gray-700 hover:bg-gray-50 w-full text-right">
            تسجيل الخروج
          </button>
        </nav>
      </div>
      
      {/* Main Content */}
      <div className="mr-64 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">لوحة تحكم المدير</h1>
          <p className="text-gray-600">إدارة شاملة لنظام ألعاب الحظ</p>
        </div>
        
        {/* Wallet Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">محفظة المدير</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {walletTotals?.adminTotal || '0'} ر.س
                  </p>
                </div>
                <div className="h-12 w-12 bg-primary bg-opacity-10 rounded-lg flex items-center justify-center">
                  <Crown className="text-primary h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">إجمالي الوكلاء</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {walletTotals?.agentTotal || '0'} ر.س
                  </p>
                </div>
                <div className="h-12 w-12 bg-secondary bg-opacity-10 rounded-lg flex items-center justify-center">
                  <Users className="text-secondary h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">إجمالي اللاعبين</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {walletTotals?.playerTotal || '0'} ر.س
                  </p>
                </div>
                <div className="h-12 w-12 bg-accent bg-opacity-10 rounded-lg flex items-center justify-center">
                  <Gamepad2 className="text-accent h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">صافي الأرباح</p>
                  <p className="text-2xl font-bold text-secondary">
                    {walletTotals?.profitTotal || '0'} ر.س
                  </p>
                </div>
                <div className="h-12 w-12 bg-secondary bg-opacity-10 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-secondary h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Game Settings */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>إعدادات اللعبة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <Label className="block text-sm font-medium text-gray-700 mb-2">
                  نسبة العائد للاعبين (RTP): {gameSettings.rtpPercentage}%
                </Label>
                <Slider
                  value={[parseFloat(gameSettings.rtpPercentage)]}
                  onValueChange={(value) => setGameSettings(prev => ({ ...prev, rtpPercentage: value[0].toString() }))}
                  max={98}
                  min={85}
                  step={0.1}
                  className="w-full"
                  data-testid="rtp-slider"
                />
              </div>
              
              <div>
                <Label className="block text-sm font-medium text-gray-700 mb-2">نوع الخوارزمية</Label>
                <Select 
                  value={gameSettings.algorithm} 
                  onValueChange={(value) => setGameSettings(prev => ({ ...prev, algorithm: value }))}
                >
                  <SelectTrigger data-testid="algorithm-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="STATIC">ثابتة</SelectItem>
                    <SelectItem value="DYNAMIC">ديناميكية</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label className="block text-sm font-medium text-gray-700 mb-2">معدل الجاكبوت</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={gameSettings.jackpotRate}
                  onChange={(e) => setGameSettings(prev => ({ ...prev, jackpotRate: e.target.value }))}
                  data-testid="jackpot-rate-input"
                />
              </div>
            </div>
            
            <Button 
              className="mt-6 bg-primary hover:bg-blue-700 text-white"
              onClick={() => updateGameSettingsMutation.mutate(gameSettings)}
              disabled={updateGameSettingsMutation.isPending}
              data-testid="save-settings-button"
            >
              {updateGameSettingsMutation.isPending ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
            </Button>
          </CardContent>
        </Card>
        
        {/* User Management */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <UserPlus className="ml-2 h-5 w-5" />
                إنشاء مستخدم جديد
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                createUserMutation.mutate({
                  userType: formData.get('userType'),
                  username: formData.get('username'),
                  password: formData.get('password'),
                  role: formData.get('userType'),
                });
              }} className="space-y-4">
                <div>
                  <Label>نوع المستخدم</Label>
                  <Select name="userType">
                    <SelectTrigger data-testid="user-type-select">
                      <SelectValue placeholder="اختر نوع المستخدم" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="agent">وكيل</SelectItem>
                      <SelectItem value="player">لاعب</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>اسم المستخدم</Label>
                  <Input name="username" placeholder="أدخل اسم المستخدم" required data-testid="username-input" />
                </div>
                
                <div>
                  <Label>كلمة المرور</Label>
                  <Input name="password" type="password" placeholder="أدخل كلمة المرور" required data-testid="password-input" />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full bg-secondary hover:bg-green-700 text-white"
                  disabled={createUserMutation.isPending}
                  data-testid="create-user-button"
                >
                  {createUserMutation.isPending ? 'جاري الإنشاء...' : 'إنشاء المستخدم'}
                </Button>
              </form>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Wallet className="ml-2 h-5 w-5" />
                إدارة الأرصدة
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                walletOperationMutation.mutate({
                  type: formData.get('operationType'),
                  targetUserId: formData.get('targetUser'),
                  amount: formData.get('amount'),
                });
              }} className="space-y-4">
                <div>
                  <Label>نوع العملية</Label>
                  <Select name="operationType">
                    <SelectTrigger data-testid="operation-type-select">
                      <SelectValue placeholder="اختر نوع العملية" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="deposit">إيداع</SelectItem>
                      <SelectItem value="withdraw">سحب</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>المستخدم المستهدف</Label>
                  <Input name="targetUser" placeholder="معرف المستخدم" required data-testid="target-user-input" />
                </div>
                
                <div>
                  <Label>المبلغ</Label>
                  <Input name="amount" type="number" placeholder="أدخل المبلغ" required data-testid="amount-input" />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full bg-accent hover:bg-orange-600 text-white"
                  disabled={walletOperationMutation.isPending}
                  data-testid="process-operation-button"
                >
                  {walletOperationMutation.isPending ? 'جاري التنفيذ...' : 'تنفيذ العملية'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
        
        {/* Transaction Log */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <History className="ml-2 h-5 w-5" />
              سجل العمليات
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">التاريخ</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">نوع العملية</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">المبلغ</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الوصف</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {transactions?.map((transaction: any) => (
                    <tr key={transaction.id} data-testid={`transaction-${transaction.id}`}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(transaction.createdAt).toLocaleString('ar-SA')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          transaction.type === 'WIN' ? 'bg-green-100 text-green-800' :
                          transaction.type === 'LOSS' ? 'bg-red-100 text-red-800' :
                          transaction.type === 'DEPOSIT' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {transaction.type === 'WIN' ? 'ربح' :
                           transaction.type === 'LOSS' ? 'خسارة' :
                           transaction.type === 'DEPOSIT' ? 'إيداع' :
                           transaction.type === 'WITHDRAW' ? 'سحب' :
                           transaction.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {transaction.amount} ر.س
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {transaction.description || '-'}
                      </td>
                    </tr>
                  )) || (
                    <tr>
                      <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                        لا توجد عمليات
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
