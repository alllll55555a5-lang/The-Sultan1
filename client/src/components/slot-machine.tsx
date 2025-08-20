import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface SlotMachineProps {
  userBalance: number;
  onBalanceUpdate: () => void;
}

export default function SlotMachine({ userBalance, onBalanceUpdate }: SlotMachineProps) {
  const { toast } = useToast();
  const [reels, setReels] = useState(['🍒', '🍒', '🍒', '🍒', '🍒']);
  const [betAmount, setBetAmount] = useState('10');
  const [isSpinning, setIsSpinning] = useState(false);
  const [gameResult, setGameResult] = useState<{
    isWin: boolean;
    winAmount: number;
    newBalance: number;
  } | null>(null);

  const spinMutation = useMutation({
    mutationFn: async (betData: { betAmount: string }) => {
      const response = await apiRequest("POST", "/api/spin", betData);
      return await response.json();
    },
    onSuccess: (data) => {
      setReels(data.reels);
      setGameResult({
        isWin: data.isWin,
        winAmount: data.winAmount,
        newBalance: data.newBalance,
      });
      setIsSpinning(false);
      onBalanceUpdate();

      if (data.isWin) {
        toast({
          title: "مبروك! 🎉",
          description: `لقد ربحت ${data.winAmount} ر.س`,
        });
      }

      // Hide result after 3 seconds
      setTimeout(() => {
        setGameResult(null);
      }, 3000);
    },
    onError: (error) => {
      setIsSpinning(false);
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
        description: "فشل في تشغيل اللعبة",
        variant: "destructive",
      });
    },
  });

  const handleSpin = () => {
    const betNum = parseFloat(betAmount);
    if (betNum <= 0) {
      toast({
        title: "خطأ",
        description: "يجب أن يكون مبلغ الرهان أكبر من صفر",
        variant: "destructive",
      });
      return;
    }

    if (betNum > userBalance) {
      toast({
        title: "رصيد غير كافي",
        description: "ليس لديك رصيد كافي للعب",
        variant: "destructive",
      });
      return;
    }

    setIsSpinning(true);
    setGameResult(null);
    
    // Spinning animation
    const spinInterval = setInterval(() => {
      setReels(['🍒', '🍋', '🍊', '🍉', '⭐', '7️⃣', '💎', '👑', '🎰'].sort(() => Math.random() - 0.5).slice(0, 5));
    }, 100);

    setTimeout(() => {
      clearInterval(spinInterval);
      spinMutation.mutate({ betAmount });
    }, 2000);
  };

  return (
    <div className="bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl shadow-2xl p-8 mb-8 text-white text-center">
      <h2 className="text-3xl font-bold mb-8">🎰 آلة الحظ</h2>
      
      <Card className="bg-white bg-opacity-20 backdrop-blur-sm border-0 mb-6">
        <CardContent className="p-6">
          <div className="grid grid-cols-5 gap-4 mb-6">
            {reels.map((symbol, index) => (
              <div 
                key={index}
                className={`bg-white bg-opacity-30 rounded-lg h-24 flex items-center justify-center transition-all duration-300 ${
                  isSpinning ? 'animate-bounce' : ''
                }`}
                data-testid={`reel-${index}`}
              >
                <span className="text-4xl">{symbol}</span>
              </div>
            ))}
          </div>
          
          <div className="flex justify-center items-center space-x-4 space-x-reverse mb-6">
            <label className="text-white font-medium">مبلغ الرهان:</label>
            <Select value={betAmount} onValueChange={setBetAmount}>
              <SelectTrigger className="w-32 text-gray-900" data-testid="bet-amount-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 ر.س</SelectItem>
                <SelectItem value="25">25 ر.س</SelectItem>
                <SelectItem value="50">50 ر.س</SelectItem>
                <SelectItem value="100">100 ر.س</SelectItem>
                <SelectItem value="250">250 ر.س</SelectItem>
                <SelectItem value="500">500 ر.س</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Button
            onClick={handleSpin}
            disabled={isSpinning || spinMutation.isPending}
            className="bg-accent hover:bg-orange-600 text-white font-bold py-4 px-8 rounded-full text-xl transition duration-200 transform hover:scale-105 disabled:opacity-50"
            data-testid="spin-button"
          >
            {isSpinning ? '🎰 يدور...' : '🎰 تدوير'}
          </Button>
        </CardContent>
      </Card>
      
      {/* Game Result */}
      {gameResult && (
        <Card className="bg-white bg-opacity-20 backdrop-blur-sm border-0" data-testid="game-result">
          <CardContent className="p-4">
            <div className="text-center">
              <h3 className="text-xl font-bold mb-2">
                {gameResult.isWin ? 'مبروك! لقد ربحت!' : 'حظ أوفر في المرة القادمة!'}
              </h3>
              {gameResult.isWin && (
                <p className="text-lg" data-testid="win-amount">
                  +{gameResult.winAmount} ر.س
                </p>
              )}
              <p className="text-sm opacity-75" data-testid="new-balance">
                الرصيد الجديد: {gameResult.newBalance} ر.س
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
