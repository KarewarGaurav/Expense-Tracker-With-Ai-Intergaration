import Grid from "@mui/material/Grid2";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

export default function DashboardLoading() {
  return (
    <Stack spacing={3}>
      <Stack spacing={0.5}>
        <Skeleton variant="text" width={180} height={40} />
        <Skeleton variant="text" width={280} />
      </Stack>
      <Grid container spacing={2.5}>
        {[0, 1, 2, 3].map((i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Skeleton variant="rounded" height={72} />
              </CardContent>
            </Card>
          </Grid>
        ))}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Skeleton variant="rounded" height={280} />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Skeleton variant="rounded" height={280} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
