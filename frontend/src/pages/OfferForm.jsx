import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Send } from 'lucide-react'
import { useRecruit } from '../context/RecruitContext'
import axios from 'axios'

const API_BASE = '/api'

const SALARY_TYPES = [
  '基本工资', '绩效工资', '年终奖',
  '交通补贴', '餐饮补贴', '通讯补贴', '住房补贴', '其他补贴'
]

const DEFAULT_BENEFITS = [
  '五险一金', '补充医疗保险', '带薪年假', '节日福利',
  '年度体检', '年终奖', '股票期权', '团建活动'
]

function emptySalaryComponent() {
  return { type: '基本工资', amount: 0, unit: '月', remark: '' }
}

function formatDateInput(d) {
  if (!d) return ''
  const date = new Date(d)
  if (isNaN(date.getTime())) return ''
  return date.toISOString().split('T')[0]
}

export default function OfferForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id
  const { candidates, positions, createOffer, updateOffer, submitOfferApproval } = useRecruit()

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    candidateId: '',
    positionId: '',
    salaryComponents: [emptySalaryComponent()],
    probationPeriod: 3,
    probationSalaryRatio: 80,
    workLocation: '',
    entryDate: '',
    reportTo: '',
    benefits: [],
    validUntil: ''
  })

  const selectedCandidate = useMemo(() => {
    return candidates.find(c => String(c._id || c.id) === String(form.candidateId))
  }, [candidates, form.candidateId])

  const selectedPosition = useMemo(() => {
    return positions.find(p => String(p._id || p.id) === String(form.positionId))
  }, [positions, form.positionId])

  const totalAnnualSalary = useMemo(() => {
    return form.salaryComponents.reduce((sum, comp) => {
      const amount = Number(comp.amount) || 0
      let multiplier = 1
      if (comp.unit === '月') multiplier = 12
      if (comp.type === '年终奖') multiplier = 1
      return sum + (amount * multiplier)
    }, 0)
  }, [form.salaryComponents])

  useEffect(() => {
    if (isEdit) {
      setLoading(true)
      axios.get(`${API_BASE}/offers/${id}`)
        .then(res => {
          const data = res.data.data || {}
          setForm({
            candidateId: String(data.candidateId || ''),
            positionId: String(data.positionId || ''),
            salaryComponents: data.salaryComponents?.length > 0
              ? data.salaryComponents
              : [emptySalaryComponent()],
            probationPeriod: data.probationPeriod ?? 3,
            probationSalaryRatio: data.probationSalaryRatio ?? 80,
            workLocation: data.workLocation || '',
            entryDate: formatDateInput(data.entryDate),
            reportTo: data.reportTo || '',
            benefits: data.benefits || [],
            validUntil: formatDateInput(data.validUntil)
          })
        })
        .catch(err => console.error(err))
        .finally(() => setLoading(false))
    }
  }, [id, isEdit])

  const setField = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const updateSalaryComponent = (idx, key, value) => {
    setForm(prev => {
      const next = [...prev.salaryComponents]
      next[idx] = { ...next[idx], [key]: value }
      return { ...prev, salaryComponents: next }
    })
  }

  const addSalaryComponent = () => {
    setForm(prev => ({
      ...prev,
      salaryComponents: [...prev.salaryComponents, emptySalaryComponent()]
    }))
  }

  const removeSalaryComponent = (idx) => {
    if (form.salaryComponents.length <= 1) return
    setForm(prev => ({
      ...prev,
      salaryComponents: prev.salaryComponents.filter((_, i) => i !== idx)
    }))
  }

  const toggleBenefit = (benefit) => {
    setForm(prev => {
      const exists = prev.benefits.includes(benefit)
      return {
        ...prev,
        benefits: exists
          ? prev.benefits.filter(b => b !== benefit)
          : [...prev.benefits, benefit]
      }
    })
  }

  const validate = () => {
    if (!form.candidateId) { alert('请选择候选人'); return false }
    if (!form.positionId) { alert('请选择职位'); return false }
    const hasSalary = form.salaryComponents.some(c => Number(c.amount) > 0)
    if (!hasSalary) { alert('请至少填写一项薪资'); return false }
    return true
  }

  const buildPayload = () => {
    const candidateName = selectedCandidate?.name || ''
    const positionName = selectedPosition?.name || ''
    return {
      candidateId: form.candidateId,
      candidateName,
      positionId: form.positionId,
      positionName,
      salaryComponents: form.salaryComponents.filter(c => Number(c.amount) > 0),
      probationPeriod: Number(form.probationPeriod),
      probationSalaryRatio: Number(form.probationSalaryRatio),
      workLocation: form.workLocation,
      entryDate: form.entryDate || undefined,
      reportTo: form.reportTo,
      benefits: form.benefits,
      validUntil: form.validUntil || undefined,
      totalAnnualSalary
    }
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    try {
      const payload = buildPayload()
      if (isEdit) {
        await updateOffer(id, payload)
      } else {
        await createOffer(payload)
      }
      navigate('/offers')
    } catch (err) {
      console.error(err)
      alert('保存失败')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setSaving(true)
    try {
      let offerId = id
      const payload = buildPayload()
      if (!isEdit) {
        const res = await createOffer(payload)
        offerId = res.data?._id || res.data?.id
      } else {
        await updateOffer(id, payload)
      }
      if (offerId) {
        await submitOfferApproval(offerId, '当前操作人')
      }
      navigate('/offers')
    } catch (err) {
      console.error(err)
      alert('提交失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="text-sm text-gray-500">加载中...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEdit ? '编辑Offer' : '新建Offer'}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-lg font-semibold text-gray-900">基本信息</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">候选人 *</label>
            <select
              value={form.candidateId}
              onChange={(e) => setField('candidateId', e.target.value)}
              disabled={isEdit}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-50"
            >
              <option value="">请选择候选人</option>
              {candidates.filter(c => c.flowStatus === '进行中' || c.currentStage === 'HR面' || c.currentStage === '录用审批').map(c => (
                <option key={c._id || c.id} value={c._id || c.id}>
                  {c.name} - {c.positionName} ({c.candidateNo})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">职位 *</label>
            <select
              value={form.positionId}
              onChange={(e) => setField('positionId', e.target.value)}
              disabled={isEdit}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-50"
            >
              <option value="">请选择职位</option>
              {positions.map(p => (
                <option key={p._id || p.id} value={p._id || p.id}>
                  {p.name} - {p.department}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">试用期（月）</label>
              <input
                type="number"
                min={0}
                max={6}
                value={form.probationPeriod}
                onChange={(e) => setField('probationPeriod', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">试用期薪资比例（%）</label>
              <input
                type="number"
                min={50}
                max={100}
                value={form.probationSalaryRatio}
                onChange={(e) => setField('probationSalaryRatio', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">工作地点</label>
            <input
              type="text"
              value={form.workLocation}
              onChange={(e) => setField('workLocation', e.target.value)}
              placeholder="例如：北京市朝阳区"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">预计入职日期</label>
              <input
                type="date"
                value={form.entryDate}
                onChange={(e) => setField('entryDate', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Offer有效期至</label>
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) => setField('validUntil', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">汇报对象</label>
            <input
              type="text"
              value={form.reportTo}
              onChange={(e) => setField('reportTo', e.target.value)}
              placeholder="例如：技术总监"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">薪资结构</h2>
              <div className="text-right">
                <p className="text-xs text-gray-500">预计年薪</p>
                <p className="text-xl font-bold text-indigo-600">¥{totalAnnualSalary.toLocaleString('zh-CN')}</p>
              </div>
            </div>

            <div className="space-y-3">
              {form.salaryComponents.map((comp, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={comp.type}
                    onChange={(e) => updateSalaryComponent(idx, 'type', e.target.value)}
                    className="w-32 rounded-lg border border-gray-300 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    {SALARY_TYPES.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={comp.amount || ''}
                    onChange={(e) => updateSalaryComponent(idx, 'amount', e.target.value)}
                    placeholder="金额"
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <select
                    value={comp.unit}
                    onChange={(e) => updateSalaryComponent(idx, 'unit', e.target.value)}
                    className="w-20 rounded-lg border border-gray-300 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="月">/月</option>
                    <option value="年">/年</option>
                    <option value="次">/次</option>
                  </select>
                  <button
                    onClick={() => removeSalaryComponent(idx)}
                    disabled={form.salaryComponents.length <= 1}
                    className="p-2 text-gray-400 hover:text-rose-600 disabled:opacity-30 disabled:hover:text-gray-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={addSalaryComponent}
              className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700"
            >
              <Plus className="h-4 w-4" />
              添加薪资项
            </button>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">福利待遇</h2>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_BENEFITS.map(benefit => {
                const checked = form.benefits.includes(benefit)
                return (
                  <button
                    key={benefit}
                    type="button"
                    onClick={() => toggleBenefit(benefit)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                      checked
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    {benefit}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        <button
          onClick={() => navigate(-1)}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          取消
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          保存草稿
        </button>
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          提交审批
        </button>
      </div>
    </div>
  )
}
