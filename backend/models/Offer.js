const mongoose = require('mongoose');

const salaryComponentSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['基本工资', '绩效工资', '年终奖', '交通补贴', '餐饮补贴', '通讯补贴', '住房补贴', '其他补贴'],
    required: true
  },
  amount: { type: Number, required: true, min: 0 },
  unit: { type: String, enum: ['月', '年', '次'], default: '月' },
  remark: { type: String }
}, { _id: false });

const approvalNodeSchema = new mongoose.Schema({
  level: { type: Number, required: true },
  role: { type: String, required: true },
  approver: { type: String },
  status: { type: String, enum: ['待审批', '已通过', '已驳回'], default: '待审批' },
  approvedAt: { type: Date },
  comment: { type: String }
}, { _id: true });

const offerSchema = new mongoose.Schema({
  offerNo: { type: String, unique: true, sparse: true },
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true },
  candidateName: { type: String, required: true },
  positionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Position', required: true },
  positionName: { type: String, required: true },
  salaryComponents: [salaryComponentSchema],
  totalAnnualSalary: { type: Number },
  probationPeriod: { type: Number, default: 3 },
  probationSalaryRatio: { type: Number, default: 80 },
  workLocation: { type: String },
  entryDate: { type: Date },
  reportTo: { type: String },
  benefits: [{ type: String }],
  status: {
    type: String,
    enum: ['草稿', '审批中', '已通过', '已驳回', '已发出', '已接受', '已拒绝'],
    default: '草稿'
  },
  currentApprovalLevel: { type: Number, default: 0 },
  approvalNodes: [approvalNodeSchema],
  createdBy: { type: String },
  rejectedReason: { type: String },
  issuedAt: { type: Date },
  acceptedAt: { type: Date },
  validUntil: { type: Date }
}, { timestamps: true });

offerSchema.pre('save', async function (next) {
  if (!this.totalAnnualSalary && this.salaryComponents && this.salaryComponents.length > 0) {
    this.totalAnnualSalary = this.salaryComponents.reduce((sum, comp) => {
      let multiplier = 1;
      if (comp.unit === '月') multiplier = 12;
      if (comp.type === '年终奖') multiplier = 1;
      return sum + (comp.amount * multiplier);
    }, 0);
  }
  next();
});

module.exports = mongoose.model('Offer', offerSchema);
