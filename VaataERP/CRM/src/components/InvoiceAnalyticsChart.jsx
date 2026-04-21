import Chart from 'react-apexcharts';

function InvoiceAnalyticsChart() {
  const options = {
    chart: {
      type: 'donut',
      height: 240,
    },
    labels: ['Invoiced', 'Received', 'Pending'],
    colors: ['#2F80ED', '#27AE60', '#E2B93B'],
    dataLabels: {
      enabled: true,
    },
    legend: {
      show: true,
      position: "bottom",
    },
    plotOptions: {
      pie: {
        donut: {
          size: '70%',
          labels: {
            show: false,
          },
        },
      },
    },
  };

  const series = [40, 35, 25]; // Data for the donut chart

  return (
    <div className="card">
        <div className="card-body">
            <h5 className="card-title">Invoice Analytics</h5>
            <Chart options={options} series={series} type="donut" height={240} />
        </div>
    </div>
  );
}

export default InvoiceAnalyticsChart;