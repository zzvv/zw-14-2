import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, FileText, Eye, Trash2 } from 'lucide-react'
import { useRecruit } from '../context/RecruitContext'

const STATUS_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: '草稿', label: '草稿' },
  { value: '审批中', label: '审批中' },
  { value: '已通过', label: '已通过' },
  { value: '已驳回', label: '已驳回' },
  { value: '已发出', label: '已发出' },
  { value: '已接受', label: '已接受' },
  { value: '已拒绝', label: '已拒绝' }
]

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

export default function OfferList() {
  const navigate = useNavigate()
  const { offers, candidates, positions, deleteOffer } = useRecruit()
  const [statusFilter, setStatusFilter] = useState('')
  const [keyword, setKeyword] = useState('')

  const filteredOffers = useMemo(() => {
    return offers.filter(o => {
      if (statusFilter && o.status !== statusFilter) return false
      if (keyword) {
        const kw = keyword.toLowerCase()
        const matchName = o.candidateName?.toLowerCase().includes(kw)
        const matchPos = o.positionName?.toLowerCase().includes(kw)
        const matchNo = o.offerNo?.toLowerCase().includes(kw)
        if (!matchName && !matchPos && !matchNo) return false
      }
      return true
    })
  }, [offers, statusFilter, keyword])

  const handleDelete = async (id, name) => {
    if (!confirm(`确定要删除 ${name} 的Offer吗？`)) return
    try {
      await deleteOffer(id)
    } catch (err) {
      console.error(err)
      alert('删除失败')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Offer管理</h1>
        <button
          onClick={() => navigate('/offers/new')}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          新建Offer
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜索候选人姓名、职位或Offer编号"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 pl-10 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {STATUS_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Offer编号</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">候选人</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">职位</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">年薪</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">创建时间</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredOffers.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500">
                  <FileText className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                  暂无Offer记录
                </td>
              </tr>
            ) : (
              filteredOffers.map(offer => (
                <tr key={offer._id || offer.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-medium text-gray-900">
                      {offer.offerNo || <span className="text-gray-400">未生成</span>}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-900">{offer.candidateName}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-900">{offer.positionName}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-900">{formatSalary(offer.totalAnnualSalary)}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusStyle(offer.status)}`}>
                      {offer.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-500">{formatDate(offer.createdAt)}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/offers/${offer._id || offer.id}`}
                        className="text-indigo-600 hover:text-indigo-900 inline-flex items-center gap-1"
                      >
                        <Eye className="h-4 w-4" />
                        详情
                      </Link>
                      {offer.status === '草稿' && (
                        <button
                          onClick={() => handleDelete(offer._id || offer.id, offer.candidateName)}
                          className="text-rose-600 hover:text-rose-900 inline-flex items-center gap-1"
                        >
                          <Trash2 className="h-4 w-4" />
                          删除
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
