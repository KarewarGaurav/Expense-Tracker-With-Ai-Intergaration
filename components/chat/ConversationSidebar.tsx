"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Add from "@mui/icons-material/Add";
import ChatBubbleOutline from "@mui/icons-material/ChatBubbleOutline";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import type { Conversation } from "@/lib/types";

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

export function ConversationSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
}: Props) {
  return (
    <Stack sx={{ height: "100%" }}>
      <Box sx={{ p: 1.5 }}>
        <Button
          fullWidth
          variant="outlined"
          startIcon={<Add />}
          onClick={onNew}
          sx={{ justifyContent: "flex-start", fontWeight: 600 }}
        >
          New chat
        </Button>
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          overflowY: "auto",
          px: 1,
          scrollbarWidth: "thin",
        }}
      >
        {conversations.length === 0 ? (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", px: 1.5, py: 2 }}
          >
            No conversations yet. Start a new chat to begin.
          </Typography>
        ) : (
          <>
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{ px: 1.5, fontWeight: 700 }}
            >
              Recent
            </Typography>
            <List dense disablePadding>
              {conversations.map((c) => {
                const active = c.id === activeId;
                return (
                  <ListItemButton
                    key={c.id}
                    selected={active}
                    onClick={() => onSelect(c.id)}
                    sx={{
                      borderRadius: 2,
                      mb: 0.5,
                      pr: 1,
                      "&:hover .conv-delete": { opacity: 1 },
                      "&.Mui-selected": {
                        bgcolor: "action.selected",
                      },
                    }}
                  >
                    <ChatBubbleOutline
                      sx={{ fontSize: 18, mr: 1.25, color: "text.secondary", flexShrink: 0 }}
                    />
                    <Typography
                      variant="body2"
                      noWrap
                      sx={{ flexGrow: 1, fontWeight: active ? 600 : 400 }}
                    >
                      {c.title}
                    </Typography>
                    <IconButton
                      size="small"
                      className="conv-delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(c.id);
                      }}
                      sx={{
                        opacity: { xs: 1, md: 0 },
                        transition: "opacity 0.15s",
                        ml: 0.5,
                      }}
                    >
                      <DeleteOutline sx={{ fontSize: 16 }} />
                    </IconButton>
                  </ListItemButton>
                );
              })}
            </List>
          </>
        )}
      </Box>
    </Stack>
  );
}
