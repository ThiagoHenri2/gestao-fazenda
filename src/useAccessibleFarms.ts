import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Farm } from './types'
import { useAuth } from './AuthContext'

/** Fazendas que o usuário logado pode ver/lançar: todas (admin) ou só as liberadas em user_farms. */
export function useAccessibleFarms() {
  const { profile } = useAuth()
  const [farms, setFarms] = useState<Farm[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!profile) {
        setFarms([])
        setLoading(false)
        return
      }
      setLoading(true)
      if (profile.role === 'admin') {
        const { data } = await supabase.from('farms').select('id, name, active').order('name')
        if (!cancelled) setFarms((data ?? []) as Farm[])
      } else {
        const { data } = await supabase
          .from('user_farms')
          .select('farms(id, name, active)')
          .eq('user_id', profile.id)
        const rows = ((data ?? []) as unknown as { farms: Farm }[]).map((row) => row.farms).filter(Boolean)
        if (!cancelled) setFarms(rows.sort((a, b) => a.name.localeCompare(b.name)))
      }
      if (!cancelled) setLoading(false)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [profile])

  return { farms, loading }
}
