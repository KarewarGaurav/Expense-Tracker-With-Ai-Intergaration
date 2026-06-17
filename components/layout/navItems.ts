import type { SvgIconComponent } from "@mui/icons-material";
import Dashboard from "@mui/icons-material/Dashboard";
import ReceiptLong from "@mui/icons-material/ReceiptLong";
import BarChart from "@mui/icons-material/BarChart";
import Category from "@mui/icons-material/Category";
import AutoAwesome from "@mui/icons-material/AutoAwesome";
import Chat from "@mui/icons-material/Chat";

export interface NavItem {
  label: string;
  href: string;
  icon: SvgIconComponent;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: Dashboard },
  { label: "Transactions", href: "/transactions", icon: ReceiptLong },
  { label: "Analytics", href: "/analytics", icon: BarChart },
  { label: "Insights", href: "/insights", icon: AutoAwesome },
  { label: "Assistant", href: "/chat", icon: Chat },
  { label: "Categories", href: "/categories", icon: Category },
];
