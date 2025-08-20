import { useEffect } from "react";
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
import { Bus, Wallet, Gamepad2, TrendingUp, Users, UserPlus, Shield, LogOut, DollarSign, Activity } from "lucide-react";

export default function AgentDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'agent')) {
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

  const { data: players } = useQuery<any[]>({
    queryKey: ["/api/users"],
    retry: false,
  });

  const { data: transactions } = useQuery<any[]>({
    queryKey: ["/api/transactions"],
    retry: false,
  });

  const createPlayerMutation = useMutation({
    mutationFn: async (playerData: any) => {
      await apiRequest("POST", "/api/users", { ...playerData, role: 'player' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "تم الإنشاء",
        description: "تم إنشاء اللاعب بنجاح",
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
        description: "فشل في إنشاء اللاعب",
        variant: "destructive",
      });
    },
  });

  const walletOperationMutation = useMutation({
    mutationFn: async (operationData: any) => {
      await apiRequest("POST", "/api/wallet/operation", operationData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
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

  const playersCount = players?.length || 0;
  const totalPlayersFunds = players?.reduce((sum: number, player: any) => sum + parseFloat(player.wallet?.balance || '0'), 0) || 0;

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Sidebar */}
      <div className="fixed inset-y-0 right-0 w-64 bg-white shadow-lg">
        <div className="p-6 border-b">
          <div className="flex items-center">
            <div className="h-10 w-10 bg-secondary rounded-full flex items-center justify-center">
              <Bus className="text-white h-5 w-5" />
            </div>
            <div className="mr-3">
              <h3 className="font-medium text-gray-900">{user?.username || 'الوكيل'}</h3>
              <p className="text-sm text-gray-500">وكيل</p>
            </div>
          </div>
        </div>
        
        <nav className="mt-6">
          <a href="#" className="flex items-center px-6 py-3 text-secondary bg-green-50 border-l-4 border-secondary">
            <Bus className="ml-3 h-5 w-5" />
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
          <h1 className="text-3xl font-bold text-gray-900">لوحة تحكم الوكيل</h1>
          <p className="text-gray-600">إدارة اللاعبين والعمليات المالية</p>
        </div>
        
        {/* Agent Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">محفظتي</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="agent-balance">
                    {user?.wallet?.balance || '0'} ر.س
                  </p>
                </div>
                <div className="h-12 w-12 bg-secondary bg-opacity-10 rounded-lg flex items-center justify-center">
                  <Wallet className="text-secondary h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">عدد اللاعبين</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="players-count">
                    {playersCount}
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
                  <p className="text-sm text-gray-600">إجمالي اللاعبين</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="total-players-funds">
                    {totalPlayersFunds.toFixed(2)} ر.س
                  </p>
                </div>
                <div className="h-12 w-12 bg-primary bg-opacity-10 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-primary h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Player Management */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <UserPlus className="ml-2 h-5 w-5" />
                إنشاء لاعب جديد
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                createPlayerMutation.mutate({
                  username: formData.get('username'),
                  password: formData.get('password'),
                  initialBalance: formData.get('initialBalance'),
                });
              }} className="space-y-4">
                <div>
                  <Label>اسم المستخدم</Label>
                  <Input name="username" placeholder="أدخل اسم المستخدم" required data-testid="player-username-input" />
                </div>
                
                <div>
                  <Label>كلمة المرور</Label>
                  <Input name="password" type="password" placeholder="أدخل كلمة المرور" required data-testid="player-password-input" />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full bg-secondary hover:bg-green-700 text-white"
                  disabled={createPlayerMutation.isPending}
                  data-testid="create-player-button"
                >
                  {createPlayerMutation.isPending ? 'جاري الإنشاء...' : 'إنشاء لاعب'}
                </Button>
              </form>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Wallet className="ml-2 h-5 w-5" />
                إدارة رصيد لاعب
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                walletOperationMutation.mutate({
                  type: formData.get('operationType'),
                  targetUserId: formData.get('playerId'),
                  amount: formData.get('amount'),
                });
              }} className="space-y-4">
                <div>
                  <Label>اختيار اللاعب</Label>
                  <Select name="playerId">
                    <SelectTrigger data-testid="player-select">
                      <SelectValue placeholder="اختر اللاعب" />
                    </SelectTrigger>
                    <SelectContent>
                      {players?.map((player: any) => (
                        <SelectItem key={player.id} value={player.id}>
                          {player.username} - رصيد: {player.wallet?.balance || '0'} ر.س
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>نوع العملية</Label>
                  <Select name="operationType">
                    <SelectTrigger data-testid="player-operation-type-select">
                      <SelectValue placeholder="اختر نوع العملية" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="deposit">إيداع</SelectItem>
                      <SelectItem value="withdraw">سحب</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>المبلغ</Label>
                  <Input name="amount" type="number" placeholder="أدخل المبلغ" required data-testid="player-amount-input" />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full bg-accent hover:bg-orange-600 text-white"
                  disabled={walletOperationMutation.isPending}
                  data-testid="process-player-operation-button"
                >
                  {walletOperationMutation.isPending ? 'جاري التنفيذ...' : 'تنفيذ العملية'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
        
        {/* Players List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="ml-2 h-5 w-5" />
              قائمة اللاعبين
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">اسم اللاعب</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الرصيد</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">تاريخ الانضمام</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {players?.map((player: any) => (
                    <tr key={player.id} data-testid={`player-${player.id}`}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {player.username}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {player.wallet?.balance || '0'} ر.س
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(player.createdAt).toLocaleDateString('ar-SA')}
                      </td>
                    </tr>
                  )) || (
                    <tr>
                      <td colSpan={3} className="px-6 py-4 text-center text-gray-500">
                        لا يوجد لاعبين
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
