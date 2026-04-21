// import { useEffect } from "react";

// const useDataTable = (selector = ".datatable") => {
//   useEffect(() => {
//     if (window.$ && window.$.fn.dataTable) {
//       window.$(selector).DataTable({
//         destroy: true, 
//         dom: "rtip",
//         language: {
//           paginate: {
//             previous: '<i className="fa fa-chevron-left"></i>',
//             next: '<i className="fa fa-chevron-right"></i>',
//           },
//         },
//       });
//     }

//     return () => {
//       if (window.$ && window.$.fn.dataTable) {
//         window.$(selector).DataTable().destroy();
//       }
//     };
//   }, [selector]);
// };

// export default useDataTable;


import { useEffect } from "react";

const useDataTable = (selector = ".datatable") => {
  useEffect(() => {
    const initDataTable = () => {
      if (window.$ && window.$.fn.dataTable) {
        window.$(selector).DataTable({
          destroy: true,
          dom: "rtip",
          language: {
            paginate: {
              previous: '<i className="fa fa-chevron-left"></i>',
              next: '<i className="fa fa-chevron-right"></i>',
            },
          },
        });
      }
    };

    initDataTable();

    return () => {
      if (window.$ && window.$.fn.dataTable) {
        window.$(selector).DataTable().destroy();
      }
    };
  }, [selector]);
};

export default useDataTable;


