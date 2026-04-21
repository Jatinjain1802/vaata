// const SalesAnalyticsChart = () => {
    import React from 'react';
    import Chart from 'react-apexcharts';
    
    function SalesAnalyticsChart() {
      const options = {
        chart: { type: 'bar', height: 300, toolbar: { show: false } },
        plotOptions: { bar: { horizontal: false } },
        legend: { show: false },
        dataLabels: { enabled: false },
        colors: ['#2F80ED', '#E2B93B'],
        grid: { borderColor: '#E2E4E6', strokeDashArray: 5, padding: { right: -10, left: 0 } },
        xaxis: { categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] },
        yaxis: {
          min: 0,
          max: 100,
          labels: {
            offsetX: -15,
            formatter: function(val) { return '$' + val }
          }
        },
        fill: { opacity: 1 }
      };
    
      const series = [
        { name: 'Received ', data: [80, 100, 50, 50, 80, 60, 100, 60, 40, 55, 30, 70] },
        { name: 'Pending ', data: [40, 60, 60, 60, 20, 80, 40, 20, 50, 70, 40, 60] }
      ];
    
      return (
        <div>
          <h3>Sales Analytics</h3>
          <Chart options={options} series={series} type="bar" height={300} />
        </div>
      );
    }
    
    export default SalesAnalyticsChart;