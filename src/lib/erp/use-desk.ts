import { useQuery } from "@tanstack/react-query";
import { getDesk } from "@/lib/erp/api";

export function useDesk() {
  return useQuery({
    queryKey: ["desk"],
    queryFn: () =>
      getDesk({
        data: {
          institutionId:
            typeof localStorage === "undefined"
              ? undefined
              : localStorage.getItem("edumanage.institution") || undefined,
        },
      }),
  });
}

export function institutionIdOf(data: { active: { institution_id: string } | null } | undefined) {
  return data?.active?.institution_id;
}
