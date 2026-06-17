import type { SvgIconComponent } from "@mui/icons-material";
import Restaurant from "@mui/icons-material/Restaurant";
import DirectionsCar from "@mui/icons-material/DirectionsCar";
import ShoppingBag from "@mui/icons-material/ShoppingBag";
import ReceiptLong from "@mui/icons-material/ReceiptLong";
import MedicalServices from "@mui/icons-material/MedicalServices";
import School from "@mui/icons-material/School";
import Movie from "@mui/icons-material/Movie";
import Savings from "@mui/icons-material/Savings";
import AccountBalanceWallet from "@mui/icons-material/AccountBalanceWallet";
import Subscriptions from "@mui/icons-material/Subscriptions";
import LocalGasStation from "@mui/icons-material/LocalGasStation";
import LocalGroceryStore from "@mui/icons-material/LocalGroceryStore";
import Category from "@mui/icons-material/Category";
import Flight from "@mui/icons-material/Flight";
import Home from "@mui/icons-material/Home";
import Pets from "@mui/icons-material/Pets";
import FitnessCenter from "@mui/icons-material/FitnessCenter";
import Coffee from "@mui/icons-material/Coffee";
import CardGiftcard from "@mui/icons-material/CardGiftcard";
import Phone from "@mui/icons-material/Phone";
import Bolt from "@mui/icons-material/Bolt";

/** Registry of selectable Material UI icons for categories. */
export const CATEGORY_ICONS: Record<string, SvgIconComponent> = {
  Restaurant,
  DirectionsCar,
  ShoppingBag,
  ReceiptLong,
  MedicalServices,
  School,
  Movie,
  Savings,
  AccountBalanceWallet,
  Subscriptions,
  LocalGasStation,
  LocalGroceryStore,
  Category,
  Flight,
  Home,
  Pets,
  FitnessCenter,
  Coffee,
  CardGiftcard,
  Phone,
  Bolt,
};

export const ICON_NAMES = Object.keys(CATEGORY_ICONS);

/** Resolve an icon name to a component, falling back to a generic icon. */
export function getCategoryIcon(name: string | null | undefined): SvgIconComponent {
  if (!name) return Category;
  return CATEGORY_ICONS[name] ?? Category;
}

export const CATEGORY_COLORS = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#84cc16",
  "#22c55e",
  "#10b981",
  "#14b8a6",
  "#0ea5e9",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];

/** Default category names available out of the box (also seeded in DB). */
export const DEFAULT_CATEGORY_NAMES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Health",
  "Education",
  "Entertainment",
  "Investment",
  "Salary",
  "Subscriptions",
  "Fuel",
  "Groceries",
  "Others",
];
