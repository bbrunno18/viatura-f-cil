import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { msgErro } from "@/lib/erros";

/** Empresas cadastradas (somente o Master enxerga todas; as demais veem só a própria). */
export function useOrganizacoes() {
  return useQuery({
    queryKey: ["organizacoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("organizacoes").select("*").order("nome");
      if (error) throw new Error(msgErro(error));
      return data ?? [];
    },
  });
}
