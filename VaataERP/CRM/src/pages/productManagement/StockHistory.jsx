
import React, { useEffect, useState } from "react";
import axios from "axios";

const StockHistory = ({ productCode }) => {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await axios.get(`http://localhost:7000/api/inventory/get/${productCode}`, { withCredentials: true });
        setLogs(res.data);
      } catch (err) {
        console.error("Error fetching history:", err);
      }
    };
    if (productCode) fetchLogs();
  }, [productCode]);

  return (
    <table className="table table-bordered">
      <thead>
        <tr>
          <th>Date</th>
          <th>Type</th>
          <th>Qty</th>
          <th>Stock Before</th>
          <th>Stock After</th>
          <th>Reference</th>
          <th>Notes</th>
        </tr>
      </thead>
      <tbody>
        {logs.map((log) => (
          <tr key={log.id}>
            <td>{new Date(log.created_at).toLocaleString()}</td>
            <td>{log.transaction_type}</td>
            <td>{log.stock_qty_adj}</td>
            <td>{log.stock_before}</td>
            <td>{log.stock_after}</td>
            <td>{log.reference || "-"}</td>
            <td>{log.notes || "-"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default StockHistory;
