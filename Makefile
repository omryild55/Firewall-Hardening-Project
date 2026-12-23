.PHONY: run cli test docker-up docker-down

run:
	python -m app.server --host 127.0.0.1 --port 8080

cli:
	python scripts/cli.py --mode compare --lang tr

test:
	python -m unittest discover -s tests -v

docker-up:
	docker compose up --build

docker-down:
	docker compose down
