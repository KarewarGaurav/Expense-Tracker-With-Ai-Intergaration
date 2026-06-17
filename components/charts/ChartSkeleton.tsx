import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";

export function ChartSkeleton({ height = 280 }: { height?: number }) {
  return (
    <Box sx={{ height, display: "flex", flexDirection: "column", gap: 1, pt: 1 }}>
      <Skeleton variant="rounded" height="70%" />
      <Skeleton variant="text" width="40%" />
    </Box>
  );
}
