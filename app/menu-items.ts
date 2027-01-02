import { FileCheck2 } from "lucide-react";
import { School, NotebookPen, CalendarDays, Library as LibraryIcon } from "lucide-react";
import { Home, Search, Users, MessageCircle, Calendar, BookOpen, CheckSquare, Bot, User, Sparkles, Settings, Info, Banknote, UserCog, Flag, ShieldAlert, Ticket, Megaphone, Radio } from "lucide-react";

export const main = [["/", "Home", Home], ["/search", "Search", Search], ["/communities", "Classrooms", School], ["/messages", "Chats", MessageCircle]] as const;
export const more = [["/cbt", "CBT", FileCheck2], ["/account", "Earnings", Banknote], ["/library", "Library", LibraryIcon], ["/live", "Live", Radio], ["/events", "Events", CalendarDays], ["/resources", "Resources", BookOpen], ["/study-plan", "Study plan", NotebookPen], ["/classmate-ai", "Classmate AI", Bot],
  ["/profile", "Profile", User], ["/billing", "Plus", Sparkles], ["/settings", "Settings", Settings], ["/about", "About", Info]] as const;
export const admin = [["/admin/popup", "Login pop-up", Megaphone], ["/admin/accounts", "Payouts", Banknote], ["/admin/payment-keys", "Service keys", Settings], ["/admin/unmatched", "Unmatched payments", Banknote], ["/admin/builder", "Edit Builder", User], ["/admin/plans", "Plans", Sparkles], ["/admin/revenue", "Revenue", Banknote], ["/admin/users", "Users", UserCog], ["/admin/reports", "Post reports", Flag],
  ["/admin/flags", "Other reports", ShieldAlert], ["/admin/tickets", "Ticket sales", Ticket], ["/admin/announcements", "Announcements", Megaphone]] as const;
export const builder = ["/builder", "About Builder", Info] as const;
