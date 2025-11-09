document.addEventListener('DOMContentLoaded', function() {
    const modal = document.getElementById("paymentModal");
    const openModalButtons = document.querySelectorAll(".open-modal-btn");
    const closeBtn = document.querySelector(".close-btn");
    const modalCourseTitle = document.getElementById("modalCourseTitle");
    const coursePaymentAmount = document.getElementById("coursePaymentAmount");

    // Function to open the modal
    function openPaymentModal(courseName) {
        modalCourseTitle.textContent = courseName;
        
        // Extract the price for display in the modal body
        const match = courseName.match(/\((.*?)\)/);
        if (match && match[1]) {
            coursePaymentAmount.textContent = courseName + " - " + match[1];
        } else {
            coursePaymentAmount.textContent = courseName;
        }

        modal.style.display = "block";
    }

    // Attach click listeners to all buttons that open the modal
    openModalButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            // Prevent default button action (if it was an <a> tag)
            e.preventDefault(); 
            
            // Get the course name from the data attribute
            const courseName = this.getAttribute('data-course-name');
            openPaymentModal(courseName);
        });
    });

    // Close the modal when the user clicks on (x)
    closeBtn.onclick = function() {
        modal.style.display = "none";
    }

    // Close the modal when the user clicks anywhere outside of the modal
    window.onclick = function(event) {
        if (event.target == modal) {
            modal.style.display = "none";
        }
    }

    // Handle Student Login link - Force navigation to React app
    const studentLoginLink = document.getElementById('student-login-link');
    if (studentLoginLink) {
        studentLoginLink.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // Always navigate to the React app URL
            const targetUrl = 'http://zexam-frontend.s3-website.ap-south-1.amazonaws.com/';
            
            // Use replace to ensure navigation happens (doesn't add to history)
            window.location.replace(targetUrl);
        });
    }
});