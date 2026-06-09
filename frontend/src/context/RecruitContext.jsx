import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import axios from 'axios'

const API_BASE = '/api'
const RecruitContext = createContext()

export const RecruitProvider = ({ children }) => {
  const [positions, setPositions] = useState([])
  const [candidates, setCandidates] = useState([])
  const [interviews, setInterviews] = useState([])
  const [talents, setTalents] = useState([])
  const [offers, setOffers] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchPositions = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/positions?${params}`)
      setPositions(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const fetchCandidates = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/candidates?${params}`)
      setCandidates(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const fetchInterviews = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/interviews?${params}`)
      setInterviews(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const fetchTalents = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/talent-pool?${params}`)
      setTalents(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const fetchOffers = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/offers?${params}`)
      setOffers(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const fetchStats = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/dashboard/stats`)
      setStats(res.data.data)
    } catch (err) { console.error(err) }
  }, [])

  const createPosition = async (data) => {
    const res = await axios.post(`${API_BASE}/positions`, data)
    await fetchPositions()
    return res.data
  }

  const createCandidate = async (data) => {
    const res = await axios.post(`${API_BASE}/candidates`, data)
    await fetchCandidates()
    return res.data
  }

  const advanceCandidate = async (id, operator) => {
    await axios.post(`${API_BASE}/candidates/${id}/advance`, { operator })
    await fetchCandidates()
  }

  const rollbackCandidate = async (id) => {
    await axios.post(`${API_BASE}/candidates/${id}/rollback`)
    await fetchCandidates()
  }

  const rejectCandidate = async (id, data) => {
    await axios.post(`${API_BASE}/candidates/${id}/reject`, data)
    await fetchCandidates()
  }

  const createInterview = async (data) => {
    const res = await axios.post(`${API_BASE}/interviews`, data)
    await fetchInterviews()
    return res.data
  }

  const submitEvaluation = async (id, data) => {
    await axios.post(`${API_BASE}/interviews/${id}/submit-evaluation`, data)
    await fetchInterviews()
  }

  const createOffer = async (data) => {
    const res = await axios.post(`${API_BASE}/offers`, data)
    await fetchOffers()
    await fetchCandidates()
    return res.data
  }

  const updateOffer = async (id, data) => {
    const res = await axios.put(`${API_BASE}/offers/${id}`, data)
    await fetchOffers()
    return res.data
  }

  const submitOfferApproval = async (id, operator) => {
    const res = await axios.post(`${API_BASE}/offers/${id}/submit`, { operator })
    await fetchOffers()
    await fetchCandidates()
    return res.data
  }

  const approveOffer = async (id, approver, comment) => {
    const res = await axios.post(`${API_BASE}/offers/${id}/approve`, { approver, comment })
    await fetchOffers()
    await fetchCandidates()
    return res.data
  }

  const rejectOffer = async (id, approver, reason) => {
    const res = await axios.post(`${API_BASE}/offers/${id}/reject`, { approver, reason })
    await fetchOffers()
    await fetchCandidates()
    return res.data
  }

  const issueOffer = async (id) => {
    const res = await axios.post(`${API_BASE}/offers/${id}/issue`)
    await fetchOffers()
    return res.data
  }

  const acceptOffer = async (id) => {
    const res = await axios.post(`${API_BASE}/offers/${id}/accept`)
    await fetchOffers()
    await fetchCandidates()
    return res.data
  }

  const deleteOffer = async (id) => {
    await axios.delete(`${API_BASE}/offers/${id}`)
    await fetchOffers()
  }

  useEffect(() => {
    fetchPositions()
    fetchCandidates()
    fetchInterviews()
    fetchTalents()
    fetchOffers()
    fetchStats()
  }, [fetchPositions, fetchCandidates, fetchInterviews, fetchTalents, fetchOffers, fetchStats])

  return (
    <RecruitContext.Provider value={{
      positions, candidates, interviews, talents, offers, stats, loading,
      fetchPositions, fetchCandidates, fetchInterviews, fetchTalents, fetchOffers, fetchStats,
      createPosition, createCandidate, advanceCandidate, rollbackCandidate, rejectCandidate,
      createInterview, submitEvaluation,
      createOffer, updateOffer, submitOfferApproval, approveOffer, rejectOffer, issueOffer, acceptOffer, deleteOffer
    }}>
      {children}
    </RecruitContext.Provider>
  )
}

export const useRecruit = () => useContext(RecruitContext)
