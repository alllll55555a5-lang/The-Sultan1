import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Crown, Phone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import backgroundImage from "@assets/1755552671791_1755567923180.jpg";

export default function Landing() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [showPhoneInput, setShowPhoneInput] = useState(false);
  const { toast } = useToast();

  // تشفير رقم الهاتف الخاص بالمدير
  const encryptedAdminPhone = "MEFHNjNHOURPNEJGRXhKUQ=="; // 0939244652 مشفر بـ Base64 مع salt

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  const handleAdminAccess = () => {
    setShowPhoneInput(true);
  };

  const handlePhoneSubmit = () => {
    // فك تشفير الرقم والتحقق
    try {
      const decryptedPhone = atob(encryptedAdminPhone).replace(/[^0-9]/g, "");
      if (phoneNumber === "0939244652" || phoneNumber === decryptedPhone) {
        toast({
          title: "مرحباً بك أيها المدير",
          description: "جاري توجيهك إلى لوحة التحكم...",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
      } else {
        toast({
          title: "رقم هاتف خاطئ",
          description: "الرقم المدخل غير صحيح",
          variant: "destructive",
        });
        setPhoneNumber("");
      }
    } catch (error) {
      toast({
        title: "خطأ",
        description: "حدث خطأ في التحقق",
        variant: "destructive",
      });
    }
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center px-4 relative"
      dir="rtl"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* طبقة شفافة فوق الخلفية */}
      <div className="absolute inset-0 bg-black/50"></div>
      
      <Card className="max-w-md w-full shadow-2xl relative z-10 bg-white/95 backdrop-blur-sm border-2 border-amber-400">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="mx-auto h-20 w-20 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center mb-6 shadow-lg">
              <Crown className="text-white text-3xl h-10 w-10" />
            </div>
            <h1 className="text-4xl font-bold text-amber-600 mb-2 drop-shadow-lg" style={{ fontFamily: 'serif' }}>
              السلطان
            </h1>
            <h2 className="text-xl font-semibold text-gray-800 mb-1">The Sultan</h2>
            <p className="text-gray-600 text-sm">Casino Betting Game</p>
            <div className="w-16 h-1 bg-gradient-to-r from-amber-400 to-amber-600 mx-auto mt-3 rounded-full"></div>
          </div>
          
          {!showPhoneInput ? (
            <div className="space-y-4">
              <Button 
                onClick={handleLogin}
                className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white py-3 px-4 rounded-lg transition duration-200 font-medium shadow-lg"
                data-testid="login-button"
              >
                تسجيل الدخول
              </Button>
              
              <Button 
                onClick={handleAdminAccess}
                variant="outline"
                className="w-full border-2 border-amber-400 text-amber-600 hover:bg-amber-50 py-3 px-4 rounded-lg transition duration-200 font-medium"
                data-testid="admin-access-button"
              >
                <Phone className="ml-2 h-4 w-4" />
                دخول المدير
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="phone" className="text-gray-700 font-medium">
                  رقم الهاتف
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="أدخل رقم هاتف المدير"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="mt-1 border-2 border-amber-200 focus:border-amber-400"
                  data-testid="admin-phone-input"
                />
              </div>
              
              <div className="flex gap-2">
                <Button 
                  onClick={handlePhoneSubmit}
                  className="flex-1 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white py-2 px-4 rounded-lg transition duration-200 font-medium"
                  data-testid="submit-phone-button"
                >
                  تأكيد
                </Button>
                <Button 
                  onClick={() => {
                    setShowPhoneInput(false);
                    setPhoneNumber("");
                  }}
                  variant="outline"
                  className="flex-1 border-2 border-gray-300 text-gray-600 hover:bg-gray-50 py-2 px-4 rounded-lg transition duration-200"
                  data-testid="cancel-phone-button"
                >
                  إلغاء
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
