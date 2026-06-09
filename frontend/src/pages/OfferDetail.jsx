import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import {
  ArrowLeft, Check, Edit, Send, Mail,
  FileText, User, Briefcase, MapPin, Calendar, Banknote,
  CheckCircle, XCircle, Clock, Award
} from 'lucide-react'
import { useRecruit } from '../context/RecruitContext'

const API_BASE = '/api'

function formatDate(d) {
  if (!d) return '-'
  const date = new Date(d)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleString('zh-CN')
}

function formatSalary(amount) {
  if (!amount) return '-'
  return `¥${amount.toLocaleString('zh-CN')}`
}

function getStatusStyle(status) {
  switch (status) {
    case '草稿': return 'bg-gray-100 text-gray-700'
    case '审批中': return 'bg-blue-100 text-blue-700'
    case '已通过': return 'bg-emerald-100 text-emerald-700'
    case '已驳回': return 'bg-rose-100 text-rose-700'
    case '已发出': return 'bg-indigo-100 text-indigo-700'
    case '已接受': return 'bg-green-100 text-green-700'
    case '已拒绝': return 'bg-red-100 text-red-700'
    default: return 'bg-gray-100 text-gray-700'
  }
}

function getApprovalStatusStyle(status) {
  switch (status) {
    case '待审批': return 'bg-yellow-100 text-yellow-700'
    case '已通过': return 'bg-emerald-100 text-emerald-700'
    case '已驳回': return 'bg-rose-100 text-rose-700'
    default: return 'bg-gray-100 text-gray-700'
  }
}

export default function OfferDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    approveOffer, rejectOffer, submitOfferApproval, issueOffer, acceptOffer
  } = useRecruit()

  const [offer, setOffer] = useState(null)
  const [loading, setLoading] = useState(false)
  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [comment, setComment] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    loadOffer()
  }, [id])

  const loadOffer = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${API_BASE}/offers/${id}`)
      setOffer(res.data.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const canSubmit = offer?.status === '草稿' || offer?.status === '已驳回'
  const canApprove = offer?.status === '审批中'
  const canReject = offer?.status === '审批中'
  const canIssue = offer?.status === '已通过'
  const canAccept = offer?.status === '已发出'
  const canEdit = offer?.status === '草稿' || offer?.status === '已驳回'

  const sortedApprovalNodes = useMemo(() => {
    if (!offer?.approvalNodes) return []
    return [...offer.approvalNodes].sort((a, b) => a.level - b.level)
  }, [offer?.approvalNodes])

  const handleSubmit = async () => {
    if (!offer) return
    setActionLoading(true)
    try {
      await submitOfferApproval(offer._id || offer.id, '当前操作人')
      await loadOffer()
    } catch (err) {
      console.error(err)
      alert('提交失败')
    } finally {
      setActionLoading(false)
    }
  }

  const handleApprove = async () => {
    if (!offer) return
    setActionLoading(true)
    try {
      await approveOffer(offer._id || offer.id, '当前操作人', comment.trim())
      setApproveModalOpen(false)
      setComment('')
      await loadOffer()
    } catch (err) {
      console.error(err)
      alert('审批失败')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    if (!offer) return
    if (!rejectReason.trim()) { alert('请输入驳回原因'); return }
    setActionLoading(true)
    try {
      await rejectOffer(offer._id || offer.id, '当前操作人', rejectReason.trim())
      setRejectModalOpen(false)
      setRejectReason('')
      await loadOffer()
    } catch (err) {
      console.error(err)
      alert('驳回失败')
    } finally {
      setActionLoading(false)
    }
  }

  const handleIssue = async () => {
    if (!offer) return
    if (!confirm('确定要发出此Offer吗？')) return
    setActionLoading(true)
    try {
      await issueOffer(offer._id || offer.id)
      await loadOffer()
    } catch (err) {
      console.error(err)
      alert('发出失败')
    } finally {
      setActionLoading(false)
    }
  }

  const handleAccept = async () => {
    if (!offer) return
    if (!confirm('候选人确认接受此Offer吗？')) return
    setActionLoading(true)
    try {
      await acceptOffer(offer._id || offer.id)
      await loadOffer()
    } catch (err) {
      console.error(err)
      alert('操作失败')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return <div className="text-sm text-gray-500">加载中...</div>
  }

  if (!offer) {
    return <div className="text-sm text-gray-500">未找到Offer信息</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Offer详情</h1>
            {offer.offerNo && (
              <p className="text-sm text-gray-500 mt-0.5">编号：{offer.offerNo}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && (
            <Link
              to={`/offers/${offer._id || offer.id}/edit`}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Edit className="h-4 w-4" />
              编辑
            </Link>
          )}
          {canSubmit && (
            <button
              onClick={handleSubmit}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {offer?.status === '已驳回' ? '重新提交审批' : '提交审批'}
            </button>
          )}
          {canIssue && (
            <button
              onClick={handleIssue}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Mail className="h-4 w-4" />
              发出Offer
            </button>
          )}
          {canAccept && (
            <button
              onClick={handleAccept}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              候选人已接受
            </button>
          )}
          {canApprove && (
            <button
              onClick={() => setApproveModalOpen(true)}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle className="h-4 w-4" />
              通过
            </button>
          )}
          {canReject && (
            <button
              onClick={() => setRejectModalOpen(true)}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              驳回
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between mb-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-gray-900">
              {offer.candidateName}
            </h2>
            <p className="text-sm text-gray-500">
              {offer.positionName}
            </p>
          </div>
          <span className={`inline-flex rounded-full px-3 py-1 text-sm font-medium ${getStatusStyle(offer.status)}`}>
            {offer.status}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
            <User className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">候选人</p>
              <p className="text-sm font-medium text-gray-900">{offer.candidateName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
            <Briefcase className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">职位</p>
              <p className="text-sm font-medium text-gray-900">{offer.positionName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
            <MapPin className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">工作地点</p>
              <p className="text-sm font-medium text-gray-900">{offer.workLocation || '-'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
            <Banknote className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">预计年薪</p>
              <p className="text-sm font-medium text-indigo-600">{formatSalary(offer.totalAnnualSalary)}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
            <Calendar className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">预计入职</p>
              <p className="text-sm font-medium text-gray-900">{formatDate(offer.entryDate)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
            <Clock className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">试用期</p>
              <p className="text-sm font-medium text-gray-900">{offer.probationPeriod}个月 ({offer.probationSalaryRatio}%薪资)</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
            <Award className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">汇报对象</p>
              <p className="text-sm font-medium text-gray-900">{offer.reportTo || '-'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3">
            <FileText className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">有效期至</p>
              <p className="text-sm font-medium text-gray-900">{formatDate(offer.validUntil)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">薪资结构</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">项目</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">金额</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">周期</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">折合年薪</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {offer.salaryComponents?.map((comp, idx) => {
                const multiplier = comp.unit === '月' ? 12 : comp.type === '年终奖' ? 1 : 1;
                return (
                  <tr key={idx}>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-gray-900">{comp.type}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-gray-900">{formatSalary(comp.amount)}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-gray-500">/{comp.unit}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <span className="text-sm font-medium text-gray-900">
                        {formatSalary(comp.amount * multiplier)}
                      </span>
                    </td>
                  </tr>
                )
              })}
              <tr className="bg-gray-50">
                <td colSpan={3} className="px-4 py-3 text-right text-sm font-semibold text-gray-900">
                  合计年薪
                </td>
                <td className="px-4 py-3 text-right text-sm font-bold text-indigo-600">
                  {formatSalary(offer.totalAnnualSalary)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {offer.benefits && offer.benefits.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">福利待遇</h3>
          <div className="flex flex-wrap gap-2">
            {offer.benefits.map((b, i) => (
              <span
                key={i}
                className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700"
              >
                {b}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">审批流程</h3>
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-px bg-gray-200" />
          <div className="space-y-6">
            {sortedApprovalNodes.map((node, idx) => {
              const isCurrent = offer.status === '审批中' && node.level === offer.currentApprovalLevel
              return (
                <div key={node._id || idx} className="relative pl-10">
                  <div
                    className={`absolute left-2 top-1.5 h-5 w-5 rounded-full border-2 ${
                      node.status === '已通过'
                        ? 'border-emerald-500 bg-emerald-500'
                        : node.status === '已驳回'
                        ? 'border-rose-500 bg-rose-500'
                        : isCurrent
                        ? 'border-blue-500 bg-white animate-pulse'
                        : 'border-gray-300 bg-white'
                    }`}
                  />
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        第{node.level}级 - {node.role}
                      </p>
                      {node.approver && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          审批人：{node.approver} · {formatDate(node.approvedAt)}
                        </p>
                      )}
                      {node.comment && (
                        <p className="text-xs text-gray-600 mt-1">
                          意见：{node.comment}
                        </p>
                      )}
                    </div>
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getApprovalStatusStyle(node.status)}`}>
                      {node.status}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {offer.rejectedReason && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
          <h3 className="text-lg font-semibold text-rose-900 mb-2">驳回原因</h3>
          <p className="text-sm text-rose-700">{offer.rejectedReason}</p>
        </div>
      )}

      {approveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900">通过审批</h3>
            <p className="mt-1 text-sm text-gray-500">
              请输入审批意见（可选）。
            </p>
            <textarea
              rows={3}
              className="mt-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="审批意见"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setApproveModalOpen(false)
                  setComment('')
                }}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                确认通过
              </button>
            </div>
          </div>
        </div>
      )}

      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900">驳回审批</h3>
            <p className="mt-1 text-sm text-gray-500">
              请输入驳回原因，候选人将回退到HR面重新评估。
            </p>
            <textarea
              rows={3}
              className="mt-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="请输入驳回原因"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setRejectModalOpen(false)
                  setRejectReason('')
                }}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                确认驳回
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
