import { LanguageSwitch } from "@/components/language-switch";
import { ShopDoor } from "@/components/shop-door";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShopDoor>
      {children}
      <div className="pb-3 text-center"><LanguageSwitch /></div>
    </ShopDoor>
  );
}
