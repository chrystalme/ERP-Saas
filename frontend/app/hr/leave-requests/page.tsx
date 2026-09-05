"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import {
  hrApi,
  LeaveRequest,
  Employee,
  CreateLeaveRequestDto,
} from "@/lib/api";

export default function LeaveRequestsPage() {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateLeaveRequestDto>({
    employeeId: "",
    leaveType: "Annual",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0],
    reason: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [reqRes, empRes] = await Promise.all([
        hrApi.listLeaveRequests(),
        hrApi.listEmployees(),
      ]);
      setRequests(reqRes.data || []);
      setEmployees(empRes.data || []);
    } catch {
      error("Failed to load leave requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId || !form.startDate || !form.endDate) {
      error("Employee and date range are required");
      return;
    }
    setSubmitting(true);
    try {
      await hrApi.createLeaveRequest(form);
      success("Leave request submitted for review!");
      setModalOpen(false);
      setForm({
        employeeId: "",
        leaveType: "Annual",
        startDate: new Date().toISOString().split("T")[0],
        endDate: new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0],
        reason: "",
      });
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to submit leave request");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (id: string, status: "Approved" | "Rejected") => {
    try {
      await hrApi.reviewLeaveRequest({
        leaveRequestId: id,
        status,
        reviewedBy: "HR Admin",
      });
      success(`Leave request marked as ${status}!`);
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Review submission failed");
    }
  };

  const columns: Column<LeaveRequest>[] = [
    {
      header: "Employee",
      accessor: (r) => <span className="emp-name">{r.employeeName || "Employee"}</span>,
      sortable: true,
    },
    {
      header: "Leave Duration",
      accessor: (r) => (
        <span>
          {new Date(r.startDate).toLocaleDateString()} — {new Date(r.endDate).toLocaleDateString()}
        </span>
      ),
      sortable: true,
    },
    {
      header: "Reason / Category",
      accessor: (r) => r.reason || "Vacation",
    },
    {
      header: "Status",
      accessor: (r) => <StatusBadge status={r.status} size="sm" />,
      sortable: true,
    },
    {
      header: "Review Actions",
      accessor: (r) => {
        if (r.status === "Pending" || (r as any).status === 0) {
          return (
            <div className="action-row">
              <button
                className="btn-review approve"
                onClick={() => handleReview(r.id, "Approved")}
              >
                ✓ Approve
              </button>
              <button
                className="btn-review reject"
                onClick={() => handleReview(r.id, "Rejected")}
              >
                ✕ Reject
              </button>
            </div>
          );
        }
        return <span className="reviewed-tag">Completed</span>;
      },
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Leave Requests…" />;

  return (
    <div className="leave-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Leave Management & Approvals</h1>
          <p className="page-desc">Time-off requests, vacation approvals, and absence calendar</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Request Leave
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Total Leave Submissions"
          value={requests.length}
          color="blue"
          icon="🏖️"
        />
        <StatCard
          title="Pending Manager Action"
          value={requests.filter((r) => r.status === "Pending" || (r as any).status === 0).length}
          color="yellow"
          icon="⏳"
        />
        <StatCard
          title="Approved Leaves"
          value={requests.filter((r) => r.status === "Approved" || (r as any).status === 1).length}
          color="green"
          icon="✓"
        />
      </div>

      <DataTable
        columns={columns}
        data={requests}
        searchPlaceholder="Search leave requests by employee or reason..."
        pageSize={15}
        emptyMessage="No leave requests found."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Submit Leave Request">
        <form onSubmit={handleSubmit}>
          <FormField
            label="Employee"
            name="employeeId"
            type="select"
            value={form.employeeId}
            onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
            options={employees.map((e) => ({ value: e.id, label: e.fullName }))}
            placeholder="Select employee..."
            required
          />
          <FormField
            label="Leave Category"
            name="leaveType"
            type="select"
            value={form.leaveType}
            onChange={(e) => setForm({ ...form, leaveType: e.target.value as any })}
            options={[
              { value: "Annual", label: "Annual Vacation Leave" },
              { value: "Sick", label: "Sick / Medical Leave" },
              { value: "Unpaid", label: "Unpaid Personal Leave" },
              { value: "Other", label: "Other / Compassionate" },
            ]}
            required
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <FormField
              label="Start Date"
              name="startDate"
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              required
            />
            <FormField
              label="End Date"
              name="endDate"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              required
            />
          </div>
          <FormField
            label="Reason / Remarks"
            name="reason"
            type="textarea"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="Provide context for manager..."
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit Request"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .leave-container {
          padding: 24px 32px 48px;
          max-width: 1440px;
          margin: 0 auto;
        }

        .header-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
        }

        .page-title {
          font-size: 24px;
          font-weight: 700;
          color: #111827;
          margin: 0 0 4px;
        }

        .page-desc {
          font-size: 14px;
          color: #6b7280;
          margin: 0;
        }

        .btn {
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
          border: 1px solid transparent;
        }

        .btn-primary {
          background: #2563eb;
          color: #ffffff;
        }

        .btn-primary:hover {
          background: #1d4ed8;
        }

        .btn-secondary {
          background: #ffffff;
          border-color: #d1d5db;
          color: #374151;
        }

        .btn-secondary:hover {
          background: #f9fafb;
          border-color: #9ca3af;
        }

        .kpi-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .emp-name {
          font-weight: 600;
          color: #111827;
        }

        .action-row {
          display: flex;
          gap: 8px;
        }

        .btn-review {
          padding: 3px 8px;
          font-size: 12px;
          border-radius: 4px;
          border: 1px solid;
          cursor: pointer;
          font-weight: 500;
        }

        .btn-review.approve {
          background: #ecfdf5;
          color: #059669;
          border-color: #a7f3d0;
        }

        .btn-review.approve:hover {
          background: #d1fae5;
        }

        .btn-review.reject {
          background: #fef2f2;
          color: #dc2626;
          border-color: #fecaca;
        }

        .btn-review.reject:hover {
          background: #fee2e2;
        }

        .reviewed-tag {
          color: #9ca3af;
          font-size: 12px;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }

        @media (max-width: 768px) {
          .leave-container {
            padding: 16px;
          }
          .header-row {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }
        }
      `}</style>
    </div>
  );
}
