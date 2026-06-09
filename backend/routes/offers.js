const express = require('express');
const router = express.Router();
const Offer = require('../models/Offer');
const Candidate = require('../models/Candidate');

const STAGES = ['简历筛选', '电话初筛', '一面', '二面', 'HR面', '录用审批', '发Offer', '入职'];

const DEFAULT_APPROVAL_NODES = [
  { level: 1, role: 'HR经理', status: '待审批' },
  { level: 2, role: '部门负责人', status: '待审批' },
  { level: 3, role: '总经理', status: '待审批' }
];

function generateOfferNo() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `OFFER-${year}${month}${day}-${rand}`;
}

function advanceCandidateToStage(candidate, targetStage, operator) {
  const targetIdx = STAGES.indexOf(targetStage);
  let currentIdx = STAGES.indexOf(candidate.currentStage);

  while (currentIdx < targetIdx) {
    if (candidate.flowHistory && candidate.flowHistory.length > 0) {
      const last = candidate.flowHistory[candidate.flowHistory.length - 1];
      last.status = '通过';
      last.completedAt = new Date();
      last.operator = operator || '系统';
    }
    currentIdx++;
    candidate.flowHistory.push({
      stage: STAGES[currentIdx],
      status: '待处理',
      enteredAt: new Date(),
      operator: operator || '系统'
    });
  }

  candidate.currentStage = targetStage;
}

router.get('/', async (req, res) => {
  try {
    const { candidateId, positionId, status, keyword } = req.query;
    const filter = {};
    if (candidateId) filter.candidateId = candidateId;
    if (positionId) filter.positionId = positionId;
    if (status) filter.status = status;
    if (keyword) {
      filter.$or = [
        { candidateName: { $regex: keyword, $options: 'i' } },
        { positionName: { $regex: keyword, $options: 'i' } },
        { offerNo: { $regex: keyword, $options: 'i' } }
      ];
    }
    const list = await Offer.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const doc = await Offer.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Offer不存在' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { candidateId } = req.body;
    const candidate = await Candidate.findById(candidateId);
    if (!candidate) return res.status(404).json({ success: false, message: '候选人不存在' });

    const doc = new Offer(req.body);
    doc.candidateName = candidate.name;
    doc.approvalNodes = DEFAULT_APPROVAL_NODES.map(n => ({ ...n }));
    await doc.save();
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const doc = await Offer.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: 'Offer不存在' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Offer.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/submit', async (req, res) => {
  try {
    const { operator } = req.body;
    const doc = await Offer.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Offer不存在' });
    if (doc.status !== '草稿' && doc.status !== '已驳回') {
      return res.status(400).json({ success: false, message: '仅草稿或已驳回状态可提交审批' });
    }

    doc.status = '审批中';
    doc.currentApprovalLevel = 1;
    doc.rejectedReason = undefined;

    if (doc.approvalNodes && doc.approvalNodes.length > 0) {
      doc.approvalNodes.forEach(node => {
        node.status = '待审批';
        node.approver = undefined;
        node.approvedAt = undefined;
        node.comment = undefined;
      });
    }
    doc.createdBy = operator || doc.createdBy;

    const candidate = await Candidate.findById(doc.candidateId);
    if (candidate && candidate.flowStatus === '进行中') {
      const currentIdx = STAGES.indexOf(candidate.currentStage);
      const approveIdx = STAGES.indexOf('录用审批');
      const hrIdx = STAGES.indexOf('HR面');

      if (currentIdx <= hrIdx || currentIdx < approveIdx) {
        advanceCandidateToStage(candidate, '录用审批', operator);
        await candidate.save();
      }
    }

    await doc.save();
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/approve', async (req, res) => {
  try {
    const { approver, comment } = req.body;
    const doc = await Offer.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Offer不存在' });
    if (doc.status !== '审批中') return res.status(400).json({ success: false, message: '当前状态不可审批' });

    const currentNode = doc.approvalNodes.find(n => n.level === doc.currentApprovalLevel);
    if (!currentNode) return res.status(400).json({ success: false, message: '未找到审批节点' });

    currentNode.status = '已通过';
    currentNode.approver = approver;
    currentNode.approvedAt = new Date();
    currentNode.comment = comment;

    const nextLevel = doc.currentApprovalLevel + 1;
    const hasNext = doc.approvalNodes.some(n => n.level === nextLevel);

    if (hasNext) {
      doc.currentApprovalLevel = nextLevel;
      const nextNode = doc.approvalNodes.find(n => n.level === nextLevel);
      if (nextNode) nextNode.status = '待审批';
    } else {
      doc.status = '已通过';
      doc.offerNo = generateOfferNo();
      doc.currentApprovalLevel = 0;

      const candidate = await Candidate.findById(doc.candidateId);
      if (candidate && candidate.flowStatus === '进行中') {
        const currentIdx = STAGES.indexOf(candidate.currentStage);
        const offerIdx = STAGES.indexOf('发Offer');
        if (currentIdx < offerIdx) {
          advanceCandidateToStage(candidate, '发Offer', approver);
          await candidate.save();
        }
      }
    }

    await doc.save();
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/reject', async (req, res) => {
  try {
    const { approver, reason } = req.body;
    const doc = await Offer.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Offer不存在' });
    if (doc.status !== '审批中') return res.status(400).json({ success: false, message: '当前状态不可驳回' });

    const currentNode = doc.approvalNodes.find(n => n.level === doc.currentApprovalLevel);
    if (!currentNode) return res.status(400).json({ success: false, message: '未找到审批节点' });

    currentNode.status = '已驳回';
    currentNode.approver = approver;
    currentNode.approvedAt = new Date();
    currentNode.comment = reason;

    doc.status = '已驳回';
    doc.rejectedReason = reason;
    doc.currentApprovalLevel = 0;

    const candidate = await Candidate.findById(doc.candidateId);
    if (candidate && candidate.flowStatus === '进行中') {
      while (candidate.flowHistory.length > 0 && candidate.flowHistory[candidate.flowHistory.length - 1].stage !== 'HR面') {
        candidate.flowHistory.pop();
      }
      if (candidate.flowHistory.length > 0) {
        candidate.flowHistory[candidate.flowHistory.length - 1].status = '待处理';
        candidate.flowHistory[candidate.flowHistory.length - 1].completedAt = undefined;
      }
      candidate.currentStage = 'HR面';
      await candidate.save();
    }

    await doc.save();
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/issue', async (req, res) => {
  try {
    const doc = await Offer.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Offer不存在' });
    if (doc.status !== '已通过') return res.status(400).json({ success: false, message: '仅审批通过后可发出' });

    doc.status = '已发出';
    doc.issuedAt = new Date();
    await doc.save();
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/accept', async (req, res) => {
  try {
    const doc = await Offer.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Offer不存在' });
    if (doc.status !== '已发出') return res.status(400).json({ success: false, message: '仅已发出状态可接受' });

    doc.status = '已接受';
    doc.acceptedAt = new Date();

    const candidate = await Candidate.findById(doc.candidateId);
    if (candidate && candidate.flowStatus === '进行中') {
      const currentIdx = STAGES.indexOf(candidate.currentStage);
      const onboardIdx = STAGES.indexOf('入职');
      if (currentIdx < onboardIdx) {
        advanceCandidateToStage(candidate, '入职', '候选人');
        candidate.flowStatus = '已录用';
        await candidate.save();
      }
    }

    await doc.save();
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
