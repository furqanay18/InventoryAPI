
pipeline {
    agent any

    stages {
        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Run Tests') {
            steps {
                sh 'npm test'
            }
        }

        stage('Build Docker Image') {
            steps {
                sh 'docker build -t inventory-api:latest .'
            }
        }

        stage('Deploy Container') {
            steps {
                sh '''
                    docker stop inventory-container || true
                    docker rm inventory-container || true
                    docker run -d \
                      --restart unless-stopped \
                      -p 3000:3000 \
                      --name inventory-container \
                      inventory-api:latest
                '''
            }
        }
    }
}
