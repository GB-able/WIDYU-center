import { AppNav } from "@/components/app-nav";
import { Attention } from "@/components/map/attention";
import { NeighborhoodMap } from "@/components/map/neighborhood-map";
import { Roster } from "@/components/map/roster";
import { elders, sortForDesk } from "@/lib/dummy";

/** 업무 순서대로 위에서 아래로: 연락할 일 → 센터에 계신 분 · 밖에 계신 분 */
export function MapScreen() {
  const { waiting, handling, present, absent, inVan } = sortForDesk(elders);
  return (
    <div className="flex h-full min-h-[820px] min-w-[1280px] bg-canvas">
      <AppNav current="지도" />
      <main className="flex min-w-0 flex-1 flex-col gap-3 p-3">
        <Attention waiting={waiting} handling={handling} />
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_500px] gap-3">
          <Roster present={present} absent={absent} />
          <NeighborhoodMap outside={elders.filter((x) => x.pos)} inVan={inVan} />
        </div>
      </main>
    </div>
  );
}
