"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Avatar from "@mui/material/Avatar";
import Tooltip from "@mui/material/Tooltip";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Divider from "@mui/material/Divider";
import MenuIcon from "@mui/icons-material/Menu";
import MenuOpen from "@mui/icons-material/MenuOpen";
import AutoAwesome from "@mui/icons-material/AutoAwesome";
import Logout from "@mui/icons-material/Logout";
import { useState } from "react";
import { NAV_ITEMS } from "./navItems";
import { useUiStore } from "@/store/uiStore";
import { signOutAction } from "@/app/(auth)/actions";
import { Toaster } from "@/components/common/Toaster";

const DRAWER_WIDTH = 248;
const COLLAPSED_WIDTH = 76;

interface Props {
  children: ReactNode;
  userEmail: string;
  userName: string;
}

export function DashboardShell({ children, userEmail, userName }: Props) {
  const pathname = usePathname();
  const { sidebarOpen, setSidebar, sidebarCollapsed, toggleSidebarCollapsed } =
    useUiStore();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const initials = (userName || userEmail || "U").charAt(0).toUpperCase();

  // Desktop width depends on the collapsed (mini) state; mobile is always full.
  const desktopWidth = sidebarCollapsed ? COLLAPSED_WIDTH : DRAWER_WIDTH;

  const renderDrawer = (collapsed: boolean) => (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Toolbar sx={{ justifyContent: collapsed ? "center" : "flex-start", px: collapsed ? 1 : 2 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <AutoAwesome color="primary" />
          {!collapsed && (
            <Typography variant="h6" fontWeight={700}>
              FinSight
            </Typography>
          )}
        </Stack>
      </Toolbar>
      <Divider />
      <List sx={{ px: 1.5, py: 2, flexGrow: 1 }}>
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <ListItem key={item.href} disablePadding sx={{ mb: 0.5 }}>
              <Tooltip
                title={collapsed ? item.label : ""}
                placement="right"
                arrow
              >
                <ListItemButton
                  component={Link}
                  href={item.href}
                  selected={active}
                  onClick={() => setSidebar(false)}
                  sx={{
                    borderRadius: 2,
                    justifyContent: collapsed ? "center" : "flex-start",
                    px: collapsed ? 1.5 : 2,
                    "&.Mui-selected": {
                      bgcolor: "primary.main",
                      color: "primary.contrastText",
                      "& .MuiListItemIcon-root": {
                        color: "primary.contrastText",
                      },
                      "&:hover": { bgcolor: "primary.dark" },
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: collapsed ? 0 : 40,
                      justifyContent: "center",
                    }}
                  >
                    <item.icon fontSize="small" />
                  </ListItemIcon>
                  {!collapsed && (
                    <ListItemText
                      primary={item.label}
                      primaryTypographyProps={{ fontWeight: 600, fontSize: 14 }}
                    />
                  )}
                </ListItemButton>
              </Tooltip>
            </ListItem>
          );
        })}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${desktopWidth}px)` },
          ml: { md: `${desktopWidth}px` },
          transition: "width 0.2s ease, margin-left 0.2s ease",
        }}
      >
        <Toolbar>
          <IconButton
            edge="start"
            onClick={() => setSidebar(true)}
            sx={{ mr: 2, display: { md: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          <Tooltip title={sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"}>
            <IconButton
              edge="start"
              onClick={toggleSidebarCollapsed}
              sx={{ mr: 2, display: { xs: "none", md: "inline-flex" } }}
            >
              {sidebarCollapsed ? <MenuIcon /> : <MenuOpen />}
            </IconButton>
          </Tooltip>
          <Box sx={{ flexGrow: 1 }} />
          <Tooltip title="Account">
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
              <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main", fontSize: 15 }}>
                {initials}
              </Avatar>
            </IconButton>
          </Tooltip>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
          >
            <Box sx={{ px: 2, py: 1 }}>
              <Typography variant="subtitle2">{userName || "Account"}</Typography>
              <Typography variant="caption" color="text.secondary">
                {userEmail}
              </Typography>
            </Box>
            <Divider />
            <form action={signOutAction}>
              <MenuItem component="button" type="submit" sx={{ width: "100%" }}>
                <ListItemIcon>
                  <Logout fontSize="small" />
                </ListItemIcon>
                Sign out
              </MenuItem>
            </form>
          </Menu>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{
          width: { md: desktopWidth },
          flexShrink: { md: 0 },
          transition: "width 0.2s ease",
        }}
      >
        <Drawer
          variant="temporary"
          open={sidebarOpen}
          onClose={() => setSidebar(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": { width: DRAWER_WIDTH, boxSizing: "border-box" },
          }}
        >
          {renderDrawer(false)}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              width: desktopWidth,
              boxSizing: "border-box",
              borderRight: "1px solid",
              borderColor: "divider",
              overflowX: "hidden",
              transition: "width 0.2s ease",
            },
          }}
        >
          {renderDrawer(sidebarCollapsed)}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${desktopWidth}px)` },
          minHeight: "100vh",
          bgcolor: "background.default",
          transition: "width 0.2s ease",
        }}
      >
        <Toolbar />
        <Box sx={{ p: { xs: 2, sm: 3 } }}>{children}</Box>
      </Box>
      <Toaster />
    </Box>
  );
}
