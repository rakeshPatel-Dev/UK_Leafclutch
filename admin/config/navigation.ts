import {
  BadgeCheck,
  FolderKanban,
  Images,
  Inbox,
  LayoutDashboard,
  MessageCircleQuestion,
  PanelsTopLeft,
  Scale,
  ScrollText,
  Settings2,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react"

export type Role = "admin" | "editor"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  roles: Role[]
}

export type NavGroup = {
  label: string
  items: NavItem[]
}

const everyone: Role[] = ["admin", "editor"]
const admins: Role[] = ["admin"]

export const navGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", href: "/", icon: LayoutDashboard, roles: everyone }],
  },
  {
    label: "Content",
    items: [
      { title: "Page sections", href: "/sections", icon: PanelsTopLeft, roles: everyone },
      { title: "Services", href: "/services", icon: Wrench, roles: everyone },
      { title: "Projects", href: "/projects", icon: FolderKanban, roles: everyone },
      { title: "Proof", href: "/proof", icon: BadgeCheck, roles: everyone },
      { title: "FAQs", href: "/faqs", icon: MessageCircleQuestion, roles: everyone },
      { title: "Media", href: "/media", icon: Images, roles: everyone },
    ],
  },
  {
    label: "Operations",
    items: [
      { title: "Enquiries", href: "/enquiries", icon: Inbox, roles: admins },
      { title: "Legal pages", href: "/legal", icon: Scale, roles: everyone },
    ],
  },
  {
    label: "Administration",
    items: [
      { title: "Site settings", href: "/settings", icon: Settings2, roles: everyone },
      { title: "Users", href: "/users", icon: Users, roles: admins },
      { title: "Audit log", href: "/audit", icon: ScrollText, roles: admins },
    ],
  },
]

export function navForRole(role: Role): NavGroup[] {
  return navGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => item.roles.includes(role)) }))
    .filter((group) => group.items.length > 0)
}

export function findNavItem(pathname: string): { group: NavGroup; item: NavItem } | null {
  for (const group of navGroups) {
    const item = group.items.find((entry) => entry.href === pathname)
    if (item) return { group, item }
  }

  return null
}
