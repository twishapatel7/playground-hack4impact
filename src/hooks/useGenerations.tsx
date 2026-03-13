import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";
import { Json } from "@/integrations/supabase/types";

export type GenerationType = "color_scheme" | "logo" | "pamphlet" | "lesson_plan";

export interface Generation {
  id: string;
  generation_type: GenerationType;
  title: string;
  params: Json;
  result: Json;
  created_at: string;
  updated_at: string;
}

export const useGenerations = (type: GenerationType) => {
  const { user } = useAuth();
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchGenerations = useCallback(async () => {
    if (!user) {
      setGenerations([]);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("marketing_generations")
        .select("*")
        .eq("generation_type", type)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setGenerations(data as Generation[]);
    } catch (error) {
      console.error("Error fetching generations:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user, type]);

  useEffect(() => {
    fetchGenerations();
  }, [fetchGenerations]);

  const saveGeneration = async (
    title: string,
    params: Json,
    result: Json
  ): Promise<Generation | null> => {
    if (!user) {
      toast.error("Please sign in to save generations");
      return null;
    }

    try {
      const { data, error } = await supabase
        .from("marketing_generations")
        .insert({
          user_id: user.id,
          generation_type: type,
          title,
          params,
          result,
        })
        .select()
        .single();

      if (error) throw error;
      
      setGenerations((prev) => [data as Generation, ...prev]);
      toast.success("Generation saved!");
      return data as Generation;
    } catch (error) {
      console.error("Error saving generation:", error);
      toast.error("Failed to save generation");
      return null;
    }
  };

  const updateGeneration = async (
    id: string,
    params: Json,
    result: Json
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from("marketing_generations")
        .update({ params, result })
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;
      
      setGenerations((prev) =>
        prev.map((g) => (g.id === id ? { ...g, params, result, updated_at: new Date().toISOString() } : g))
      );
      toast.success("Generation updated!");
      return true;
    } catch (error) {
      console.error("Error updating generation:", error);
      toast.error("Failed to update generation");
      return false;
    }
  };

  const deleteGeneration = async (id: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from("marketing_generations")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;
      
      setGenerations((prev) => prev.filter((g) => g.id !== id));
      toast.success("Generation deleted!");
      return true;
    } catch (error) {
      console.error("Error deleting generation:", error);
      toast.error("Failed to delete generation");
      return false;
    }
  };

  return {
    generations,
    isLoading,
    saveGeneration,
    updateGeneration,
    deleteGeneration,
    refetch: fetchGenerations,
  };
};
