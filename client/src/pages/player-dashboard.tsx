import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Gamepad2, Wallet, Trophy, RotateCcw } from "lucide-react";
import SlotMachine from "@/components/slot-machine";

export default function PlayerDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'player')) {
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

  const { data: transactions } = useQuery<any[]>({
    queryKey: ["/api/transactions"],
    retry: false,
  });

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  if (isLoading) {
    return <div>جاري التحميل...</div>;
  }

  // Calculate player stats
  const totalBets = transactions?.filter((t: any) => t.type === 'LOSS').reduce((sum: number, t: any) => sum + parseFloat(t.amount), 0) || 0;
  const totalWins = transactions?.filter((t: any) => t.type === 'WIN').reduce((sum: number, t: any) => sum + parseFloat(t.amount), 0) || 0;
  const totalSpins = transactions?.filter((t: any) => t.type === 'LOSS').length || 0;

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <div className="h-10 w-10 bg-accent rounded-full flex items-center justify-center">
                <Gamepad2 className="text-white h-5 w-5" />
              </div>
              <div className="mr-3">
                <h1 className="text-xl font-bold text-gray-900" data-testid="player-username">
                  {user?.username || 'اللاعب'}
                </h1>
                <p className="text-sm text-gray-500">لاعب</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4 space-x-reverse">
              <div className="bg-accent bg-opacity-10 px-4 py-2 rounded-lg">
                <span className="text-sm text-gray-600">رصيدي:</span>
                <span className="text-lg font-bold text-accent mr-2" data-testid="player-balance">
                  {user?.wallet?.balance || '0'} ر.س
                </span>
              </div>
              <button 
                onClick={handleLogout}
                className="text-gray-500 hover:text-gray-700"
                data-testid="logout-button"
              >
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Slot Machine Game */}
        <SlotMachine 
          userBalance={parseFloat(user?.wallet?.balance || '0')}
          onBalanceUpdate={() => {
            queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
            queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
          }}
        />
        
        {/* Player Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">إجمالي الرهانات</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="total-bets">
                    {totalBets.toFixed(2)} ر.س
                  </p>
                </div>
                <div className="h-12 w-12 bg-accent bg-opacity-10 rounded-lg flex items-center justify-center">
                  <Wallet className="text-accent h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">إجمالي الأرباح</p>
                  <p className="text-2xl font-bold text-secondary" data-testid="total-wins">
                    {totalWins.toFixed(2)} ر.س
                  </p>
                </div>
                <div className="h-12 w-12 bg-secondary bg-opacity-10 rounded-lg flex items-center justify-center">
                  <Trophy className="text-secondary h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">عدد الدورات</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="total-spins">
                    {totalSpins}
                  </p>
                </div>
                <div className="h-12 w-12 bg-primary bg-opacity-10 rounded-lg flex items-center justify-center">
                  <RotateCcw className="text-primary h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Recent Games */}
        <Card>
          <CardHeader>
            <CardTitle>آخر الألعاب</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {transactions?.slice(0, 10).map((transaction: any) => (
                <div 
                  key={transaction.id} 
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                  data-testid={`transaction-${transaction.id}`}
                >
                  <div className="flex items-center">
                    <div className="text-2xl ml-4">🎰</div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {transaction.type === 'WIN' ? 'ربح' : 
                         transaction.type === 'LOSS' ? 'رهان' : 
                         transaction.type}
                      </p>
                      <p className="text-sm text-gray-500">
                        {new Date(transaction.createdAt).toLocaleString('ar-SA')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${
                      transaction.type === 'WIN' ? 'text-secondary' : 'text-error'
                    }`}>
                      {transaction.type === 'WIN' ? '+' : '-'}{transaction.amount} ر.س
                    </p>
                    <p className="text-xs text-gray-500">
                      {transaction.type === 'WIN' ? 'ربح' : 'خسارة'}
                    </p>
                  </div>
                </div>
              )) || (
                <div className="text-center text-gray-500">
                  لا توجد ألعاب سابقة
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
